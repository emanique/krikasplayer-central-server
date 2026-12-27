// Copyright (C) 2017-2023 Smart code 203358507
// Changed for KriKas Player, 2026-12-27.

if (typeof process.env.SENTRY_DSN === 'string') {
    const Sentry = require('@sentry/browser');
    Sentry.init({ dsn: process.env.SENTRY_DSN });
}

const Bowser = require('bowser');
const browser = Bowser.parse(window.navigator?.userAgent || '');
if (browser?.platform?.type === 'desktop') {
    document.querySelector('meta[name="viewport"]')?.setAttribute('content', '');
}

const React = require('react');
const ReactDOM = require('react-dom/client');
const { HashRouter } = require('react-router-dom');
const i18n = require('i18next');
const { initReactI18next } = require('react-i18next');
const stremioTranslations = require('stremio-translations');
const App = require('./App');
const { default: WebUpdateScreen } = require('./App/WebUpdateScreen');
const { CoreProvider } = require('./core');
const { FileDropProvider, PlatformProvider } = require('./common');
const { WindowFocusedProvider } = require('./common/useRouteFocused');
const { name: os } = require('./common/Platform/device');

// Texts where "Stremio" is this app itself show "KriKas Player" (same list as app/build.rs in
// the Windows app). The others (account, terms, stremio.com) are about the official service.
const APP_NAME_KEYS = [
    'STORAGE_FULL_TEXT', 'UPGRADE', 'MANUAL_UPDATE_TITLE', 'MANUAL_UPDATE_LINE1', 'UPDATER_TITLE',
    'ABOUT_STREMIO', 'EXTERNAL_OPENING_YOUTUBE', 'EXTERNAL_OPENING_APP', 'CALENDAR_ADDED',
    'RESTART_REQUIRED_MESSAGE', 'TIP_LOCALFILES', 'WELCOME_DOWNLOADS_BODY'
];

// Texts of KriKas Player itself, in Portuguese and, for every other language, in English.
const OWN_TEXTS = {
    en: {
        KRIKAS_SLOGAN: 'Your films, from your own server',
        KRIKAS_SLOGAN_ALL: 'Everything the server of the house keeps, on any screen of the network.',
        KRIKAS_ACCOUNT: 'Compatible with Stremio: sign in with your Stremio account, or go in as a guest.',
        KRIKAS_FEATURED: 'Featured',
        KRIKAS_COMPATIBLE: 'Compatible with Stremio, not affiliated with it',
        KRIKAS_BASED_ON: 'Changed version of stremio-web © Smart code · GPL-2.0',
    },
    pt: {
        KRIKAS_SLOGAN: 'Os seus filmes, a partir do seu servidor',
        KRIKAS_SLOGAN_ALL: 'Tudo o que o servidor da casa guarda, em qualquer ecrã da rede.',
        KRIKAS_ACCOUNT: 'Compatível com o Stremio: entre com a sua conta Stremio, ou como convidado.',
        KRIKAS_FEATURED: 'Em destaque',
        KRIKAS_COMPATIBLE: 'Compatível com o Stremio, sem ligação oficial',
        KRIKAS_BASED_ON: 'Versão alterada do stremio-web © Smart code · GPL-2.0',
    },
};

const withAppName = (language, texts) => ({
    ...texts,
    ...(language.startsWith('pt') ? OWN_TEXTS.pt : OWN_TEXTS.en),
    ...Object.fromEntries(APP_NAME_KEYS
        .filter((key) => typeof texts[key] === 'string')
        .map((key) => [key, texts[key].replace(/Stremio/g, 'KriKas Player')]))
});

const translations = Object.fromEntries(Object.entries(stremioTranslations()).map(([key, value]) => [key, {
    translation: withAppName(key, value)
}]));

i18n
    .use(initReactI18next)
    .init({
        resources: translations,
        lng: 'en-US',
        fallbackLng: 'en-US',
        interpolation: {
            escapeValue: false
        }
    });

const appInfo = {
    appVersion: process.env.VERSION,
    shellVersion: null,
    platform: globalThis.chrome?.webview ? 'desktop' : 'web',
    os,
    notificationTemplates: ['prompt', 'spotlight-intro']
};

const root = ReactDOM.createRoot(document.getElementById('app'));
root.render(
    <React.StrictMode>
        <PlatformProvider>
            <CoreProvider appInfo={appInfo}>
                <FileDropProvider>
                    <HashRouter>
                        <WindowFocusedProvider>
                            <WebUpdateScreen />
                            <App />
                        </WindowFocusedProvider>
                    </HashRouter>
                </FileDropProvider>
            </CoreProvider>
        </PlatformProvider>
    </React.StrictMode>
);
