import type { FirebaseApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';
import { environment } from '../../../environments/environment';

let _app: Promise<FirebaseApp> | undefined;
let _db: Promise<Firestore> | undefined;

/**
 * Browser-only: loads the Firebase SDK on first use and shares one app instance, so prerendered
 * marketing pages never ship or run Firebase.
 */
export const getFirebaseApp = () =>
	(_app ??= import('firebase/app').then(
		({ getApps, initializeApp }) => getApps()[0] ?? initializeApp(environment.firebase),
	));

/**
 * Firestore with a persistent local cache, so the till keeps reading and queueing writes while the
 * internet is down and syncs when it is back (roadmap F-06).
 */
export const getDb = () =>
	(_db ??= Promise.all([import('firebase/firestore'), getFirebaseApp()]).then(
		([{ initializeFirestore, persistentLocalCache, persistentMultipleTabManager }, app]) =>
			initializeFirestore(app, {
				localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
			}),
	));
