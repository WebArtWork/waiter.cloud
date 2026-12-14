import { Service, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import type { FiscalInfo } from '../sales/sales.model';

/**
 * Client side of the it.webart.work server work (CRM.md → Server API for it.webart.work). Nothing
 * here is switched on: every flag is false until the user agrees the endpoints and the server ships
 * them. Pages check the flags and show "coming next"; the till never waits on these calls.
 */
export const INTEGRATIONS = {
	/** PRRO fiscal receipts, refunds and X/Z reports (L-01..L-05). */
	fiscal: false,
	/** Monobank online payment per business (G-04). */
	payments: false,
	/** Telegram alerts: new guest orders, low reviews, low stock, daily summary (R-05, I-06). */
	alerts: false,
} as const;

export class NotConnectedError extends Error {
	constructor(feature: keyof typeof INTEGRATIONS) {
		super(`${feature} is not connected yet`);
	}
}

export interface Invoice {
	invoiceId: string;
	checkoutUrl: string;
}

export type InvoiceStatus = 'created' | 'processing' | 'success' | 'failure' | 'expired';

/**
 * Proposed it.webart.work calls. Each sends the Firebase ID token so the server can check the uid
 * and the member's role in Firestore before acting for a business.
 */
@Service()
export class IntegrationsService {
	private readonly _auth = inject(AuthService);

	/** POST /api/waiter/fiscal/receipt: the server registers the receipt and writes `fiscal`. */
	fiscalizeReceipt(businessId: string, receiptId: string) {
		return this._call<FiscalInfo>('fiscal', '/api/waiter/fiscal/receipt', { businessId, receiptId });
	}

	/** POST /api/waiter/fiscal/refund: fiscal refund receipt for a refunded sale. */
	fiscalizeRefund(businessId: string, receiptId: string) {
		return this._call<FiscalInfo>('fiscal', '/api/waiter/fiscal/refund', { businessId, receiptId });
	}

	/** POST /api/waiter/fiscal/shift: opens (`open`) or closes with a Z report (`close`). */
	fiscalShift(businessId: string, shiftId: string, action: 'open' | 'close') {
		return this._call<{ status: 'done' | 'error'; zReportUrl?: string; error?: string }>(
			'fiscal',
			'/api/waiter/fiscal/shift',
			{ businessId, shiftId, action },
		);
	}

	/** POST /api/waiter/pay/create: Monobank invoice for a guest order, paid to the business. */
	createInvoice(businessId: string, orderId: string, returnUrl: string) {
		return this._call<Invoice>('payments', '/api/waiter/pay/create', { businessId, orderId, returnUrl });
	}

	/** POST /api/waiter/pay/status: refreshes the invoice; the server marks the order paid. */
	invoiceStatus(businessId: string, orderId: string) {
		return this._call<{ status: InvoiceStatus }>('payments', '/api/waiter/pay/status', { businessId, orderId });
	}

	/** POST /api/waiter/alerts/order: tells the business's Telegram chat about a guest order. */
	alertOrder(businessId: string, orderId: string) {
		return this._call<{ sent: boolean }>('alerts', '/api/waiter/alerts/order', { businessId, orderId });
	}

	private async _call<T>(feature: keyof typeof INTEGRATIONS, path: string, body: object): Promise<T> {
		if (!INTEGRATIONS[feature]) throw new NotConnectedError(feature);

		const user = await this._auth.ensureUser();
		const response = await fetch(environment.apiUrl + path, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
			body: JSON.stringify(body),
		});
		if (!response.ok) throw new Error(`${path}: ${response.status}`);

		return (await response.json()) as T;
	}
}
