// KriKas Player: writes src/icons/icons.json from the Phosphor icons (MIT), under the names the
// web player asks for. The few brand marks Phosphor lacks come from @stremio/stremio-icons (MIT).
//   npm pack @phosphor-icons/core@2.1.1 @stremio/stremio-icons@5.21.0   (unpack both somewhere)
//   node scripts/build-icons.mjs <phosphor package folder> <stremio-icons package folder>
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const [phosphor, brands] = process.argv.slice(2);
// name: 'phosphor-icon weight'
const MAP = {
    'about': 'info bold', 'account': 'user-circle bold', 'actors': 'mask-happy bold', 'add-to-library': 'bookmark-simple regular',
    'add': 'plus bold', 'addons-outline': 'plugs-connected regular', 'addons': 'plugs-connected fill', 'android': 'android-logo fill',
    'anime-outline': 'sparkle regular', 'anime': 'sparkle fill', 'arrow-down': 'arrow-down bold', 'aspect-ratio': 'frame-corners bold',
    'audio-tracks': 'waveform bold', 'audio': 'speaker-high bold', 'bin': 'trash bold', 'calendar-outline': 'calendar-dots regular',
    'calendar-thin': 'calendar-dots light', 'calendar': 'calendar-dots fill', 'caret-down': 'caret-down bold', 'caret-up': 'caret-up bold',
    'caret-left': 'caret-left bold', 'caret-right': 'caret-right bold', 'cast-connected': 'screencast fill', 'cast': 'screencast bold',
    'channels-outline': 'broadcast regular', 'channels': 'broadcast fill', 'chapters': 'list-numbers bold', 'checkmark': 'check bold',
    'chevron-back': 'arrow-left bold', 'chevron-down': 'caret-down bold', 'chevron-forward': 'caret-right bold', 'chevron-up': 'caret-up bold',
    'clock': 'clock bold', 'close': 'x bold', 'cloud-library': 'cloud-check regular', 'cloud-off': 'cloud-slash bold', 'cloud-sync': 'cloud-arrow-up bold',
    'day': 'sun bold', 'delete': 'trash bold', 'details': 'article bold', 'device-phone': 'device-mobile bold', 'device-tv': 'television-simple bold',
    'discover-outline': 'binoculars regular', 'discover': 'binoculars fill', 'dot-arrow': 'arrow-elbow-down-right bold', 'download': 'download-simple bold',
    'drag-handle': 'dots-six-vertical bold', 'edit': 'pencil-simple bold', 'episodes': 'queue bold', 'exit': 'sign-out bold',
    'external-player': 'arrow-square-out bold', 'eye-off': 'eye-slash bold', 'eye': 'eye bold', 'facebook': 'facebook-logo fill',
    'filters-outline': 'sliders-horizontal regular', 'filters': 'sliders-horizontal bold', 'glasses': 'eyeglasses bold', 'grid': 'squares-four bold',
    'heart-outline': 'heart bold', 'heart': 'heart fill', 'help': 'lifebuoy bold', 'home-outline': 'house-line regular', 'home': 'house-line fill',
    'hourglass': 'hourglass-medium bold', 'in-cinema': 'ticket bold', 'keyboard': 'keyboard bold', 'language': 'translate bold',
    'library-outline': 'bookmarks regular', 'library': 'bookmarks fill', 'link': 'link bold', 'linux': 'linux-logo fill', 'list': 'list-bullets bold',
    'local-import': 'file-arrow-down bold', 'lock': 'lock-simple bold', 'macos': 'apple-logo fill', 'magnet-link': 'magnet-straight bold',
    'maximize': 'corners-out bold', 'megaphone': 'megaphone-simple bold', 'memory': 'memory bold', 'mic': 'microphone bold', 'minimize': 'corners-in bold',
    'more-horizontal': 'dots-three-outline fill', 'more-vertical': 'dots-three-outline-vertical fill', 'movies-outline': 'film-slate regular',
    'movies': 'film-slate fill', 'network': 'share-network bold', 'next': 'skip-forward fill', 'night': 'moon bold',
    'notifications-outline': 'bell regular', 'notifications': 'bell fill', 'open-in-browser': 'arrow-square-out bold', 'pause': 'pause fill',
    'person-outline-edit': 'user-gear bold', 'person-outline': 'user regular', 'person': 'user fill', 'pip-enter': 'picture-in-picture bold',
    'pip-exit': 'picture-in-picture fill', 'play-outline': 'play bold', 'play': 'play fill', 'reddit': 'reddit-logo fill', 'remote': 'game-controller bold',
    'remove-from-library': 'bookmark-simple fill', 'remove': 'minus bold', 'replay': 'arrow-counter-clockwise bold', 'reset': 'arrows-counter-clockwise bold',
    'rotate': 'device-rotate bold', 'scale': 'arrows-out-simple bold', 'search-outline': 'magnifying-glass regular', 'search': 'magnifying-glass bold',
    'series-outline': 'television regular', 'series': 'television fill', 'settings-outline': 'faders regular', 'settings': 'faders fill',
    'share': 'share-fat bold', 'skip-15-back': 'rewind bold', 'skip-15-forward': 'fast-forward bold', 'skip-back': 'rewind fill',
    'skip-forward': 'fast-forward fill', 'sort-up-down': 'arrows-down-up bold', 'speed': 'gauge bold', 'star-outline': 'star bold',
    'star-rating-full': 'star fill', 'star-rating-half': 'star-half fill', 'star': 'star fill', 'subtitles': 'closed-captioning bold',
    'thumbs-up-outline': 'thumbs-up bold', 'thumbs-up': 'thumbs-up fill', 'trailer': 'film-strip bold', 'tv-outline': 'television-simple regular',
    'tv': 'television-simple fill', 'video-scale-crop': 'crop bold', 'video-scale-fit': 'arrows-in-line-horizontal bold',
    'video-scale-stretch': 'arrows-out-line-horizontal bold', 'volume-high': 'speaker-high fill', 'volume-low': 'speaker-low fill',
    'volume-medium': 'speaker-low fill', 'volume-mute': 'speaker-x fill', 'volume-off': 'speaker-none fill', 'warning': 'warning bold',
    'windows': 'windows-logo fill', 'x': 'x-logo bold', 'youtube': 'youtube-logo fill',
};
const BRANDS = ['hdr', 'imdb-outline', 'imdb', 'trakt', 'vlc'];
// The mark of KriKas Player in one colour.
const SYMBOL = path.join(path.dirname(new URL(import.meta.url).pathname), '../assets/images/symbol_mono.svg');

const parse = (svg) => ({
    viewBox: svg.match(/viewBox="([^"]+)"/)[1],
    body: svg.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>[\s\S]*$|<metadata>[\s\S]*?<\/metadata>|<rect width="256" height="256" fill="none"\/>/g, ''),
});
const icons = {};
for (const [name, value] of Object.entries(MAP)) {
    const [icon, weight] = value.split(' ');
    icons[name] = parse(fs.readFileSync(path.join(phosphor, 'assets', weight, weight === 'regular' ? `${icon}.svg` : `${icon}-${weight}.svg`), 'utf8'));
}
const source = fs.readFileSync(path.join(brands, 'react/dist/index.js'), 'utf8');
const all = new Function(`return ${source.slice(source.indexOf('{ about:'), source.indexOf('};', source.indexOf('{ about:')) + 1)}`)();
const css = (style) => Object.entries(style).map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${v}`).join(';');
for (const name of BRANDS) {
    icons[name] = { viewBox: all[name].viewBox, body: all[name].paths.map(({ d, style }) => `<path d="${d}" style="${css(style)}"/>`).join('') };
}
icons.symbol = parse(fs.readFileSync(SYMBOL, 'utf8'));
fs.writeFileSync(pathToFileURL(path.join(path.dirname(SYMBOL), '../../src/icons/icons.json')), JSON.stringify(icons, null, 1) + '\n');
console.log(Object.keys(icons).length, 'icons');
