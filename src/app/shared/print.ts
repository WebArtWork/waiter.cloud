/** Prints only the `.w-print-area` on the page (a receipt, a report). Browser only. */
export function printArea(document: Document) {
	document.body.classList.add('w-printing');
	document.defaultView?.print();
	document.body.classList.remove('w-printing');
}
