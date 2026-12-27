// Copyright (C) 2026 KriKas (KriKas Player)

const { describe, expect, test } = require('@jest/globals');
const stremioTranslations = require('stremio-translations');
const { addonText, withAppName } = require('../src/common/appName');
const krikasTexts = require('../src/common/krikasTexts');

const OTHER_NAME = /stremij?[oóua]|стр[еэ]м[иі]о|סטרימיו|استریمی?و|स्ट्र[ेै]मियो|স্ট্র[িে]মিও|스트레미오|ストレミオ/i;

describe('the name on the screen', () => {
    test('is KriKas Player in every language', () => {
        const wrong = Object.entries({ ...stremioTranslations(), ...krikasTexts })
            .flatMap(([language, texts]) => Object.entries(withAppName({ ...texts, ...krikasTexts[language] }))
                .filter(([, text]) => OTHER_NAME.test(text))
                .map(([key]) => `${language} ${key}`));
        expect(wrong).toEqual([]);
        expect(withAppName({ a: 'À propos de Stremio', b: 'l’agenda d\'Stremio' })).toEqual({
            a: 'À propos de KriKas Player', b: 'l’agenda de KriKas Player'
        });
    });

    test('is not put on what add-ons are', () => {
        expect(addonText('OpenSubtitles v3 Addon for Stremio')).toBe('OpenSubtitles v3 Addon');
        expect(addonText('Stremio\'s catalog, for Stremio.')).toBe('Catalog.');
        expect(addonText('Cinemeta')).toBe('Cinemeta');
        expect(addonText('Stremio')).toBe('Addon');
        expect(addonText(undefined)).toBe(undefined);
    });
});
