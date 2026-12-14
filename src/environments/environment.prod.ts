export const environment: {
	firebase: {
		apiKey: string;
		authDomain: string;
		projectId: string;
		storageBucket: string;
		messagingSenderId: string;
		appId: string;
		measurementId: string;
	};
	apiUrl: string;
	production: boolean;
	companyId: string;
	defaultLanguage: string;
	languages: AppLanguage[];
} = {
	// Public web app config of the Firebase project `waiter-cloud`; access is guarded by firestore.rules.
	firebase: {
		apiKey: 'AIzaSyBbacwHCC0irzkeUXdYc-WJKwRTUmJ3bMc',
		authDomain: 'waiter-cloud.firebaseapp.com',
		projectId: 'waiter-cloud',
		storageBucket: 'waiter-cloud.firebasestorage.app',
		messagingSenderId: '1040801820067',
		appId: '1:1040801820067:web:85c0c71d0894709e0d3e16',
		measurementId: 'G-FWS4K671NX',
	},
	apiUrl: 'https://it.webart.work',
	production: true,
	companyId: 'waiter-cloud',
	defaultLanguage: 'en',
	languages: [
		{
			code: 'en',
			name: 'English',
			nativeName: 'English',
			flagSrc: 'flags/united-kingdom.svg',
			htmlLang: 'en',
			population: 280,
		},
		{
			code: 'ua',
			name: 'Ukrainian',
			nativeName: 'Українська',
			flagSrc: 'flags/ukraine.svg',
			htmlLang: 'uk',
			population: 35,
		},
	],
};

export interface AppLanguage {
	code: string;
	name: string;
	nativeName: string;
	flagSrc: string;
	htmlLang: string;
	population: number;
}
