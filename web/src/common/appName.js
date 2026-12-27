// Copyright (C) 2026 KriKas (KriKas Player)

const APP_NAME = 'KriKas Player';

// The name that the texts of stremio-translations carry, as each language writes and declines it.
const OTHER_NAME = 'stremij?[oóua]|стр[еэ]м[иі]о|סטרימיו|استریمی?و|स्ट्र[ेै]मियो|স্ট্র[িে]মিও|스트레미오|ストレミオ';

const withAppName = (texts) => Object.fromEntries(Object.entries(texts).map(([key, text]) => [
    key,
    typeof text === 'string' ?
        text
            .replace(new RegExp(`\\bd['’](?=${OTHER_NAME})`, 'gi'), 'de ')
            .replace(new RegExp(OTHER_NAME, 'gi'), APP_NAME)
        :
        text
]));

// Names and descriptions that add-ons bring: only the name is left out ("Addon for Stremio" is
// "Addon"), because they are not made by KriKas Player.
const addonText = (text) => {
    if (typeof text !== 'string' || !/stremio/i.test(text)) return text;
    const rest = text
        .replace(/\s+(?:for|in|on|to|with|from|by|para|no|do|pour|für|per)\s+(?:the\s+|o\s+)?stremio(?:'s)?(?![\w-])/gi, '')
        .replace(/stremio(?:'s)?[\s_-]*/gi, '')
        .replace(/\s+([.,;:!?)])/g, '$1')
        .replace(/[,;:]+(?=[.!?]|$)/g, '')
        .trim();
    return rest.length > 0 ? rest.charAt(0).toUpperCase() + rest.slice(1) : 'Addon';
};

module.exports = { APP_NAME, addonText, withAppName };
