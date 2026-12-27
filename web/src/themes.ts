// Changed for KriKas Player, 2026-12-27.
// KriKas Player: the themes of the web player. Every palette is our own; there are no pictures and
// no themes that change with the date. The choice is kept in the account settings (interfaceTheme),
// under the same ids as in the apps, so that they follow each other.

import EXTRA_THEMES, { ORDER, type Theme } from './themesExtra';

const DEFAULT_THEME: Theme = {
    manifest: { id: 'krikas', name: 'KriKas', scheme: 'dark' },
    variables: {
        'background-color-primary': 'rgb(23, 18, 28)',
        'background-color-secondary': 'rgb(58, 32, 30)',
        'foreground-color-primary': 'rgb(255, 244, 230)',
        'foreground-color-secondary': 'rgb(204, 190, 186)',
        'surface-background-color': 'rgba(255, 226, 204, 0.08)',
        'overlay-background-color': 'rgba(23, 18, 28, 0.7)',
        'modal-background-color': 'rgb(38, 29, 39)',
        'modal-backdrop-color': 'rgba(10, 6, 10, 0.55)',
        'drop-shadow-color': 'rgba(10, 6, 10, 0.6)',
        'accent-background-color': 'rgb(255, 128, 26)',
        'accent-gradient': 'linear-gradient(165deg, #ffa41b 5%, #ff7a16 55%, #f9571a 100%)',
        'accent-foreground-color': 'rgb(35, 18, 8)',
        'action-background-color': 'rgb(255, 128, 26)',
        'action-foreground-color': 'rgb(35, 18, 8)',
        'notice-color': 'rgb(255, 200, 87)',
        'filters-color': 'rgb(122, 58, 24)',
        'success-color': 'rgb(76, 187, 138)',
        'warning-color': 'rgb(255, 178, 72)',
        'danger-color': 'rgb(236, 82, 91)',
    },
};

const THEMES = [DEFAULT_THEME, ...ORDER.map((id) => EXTRA_THEMES.find(({ manifest }) => manifest.id === id)).filter((theme): theme is Theme => !!theme)];

const themes = {
    default: DEFAULT_THEME.manifest.id,
};

export const listThemes = () => THEMES;

// An id of another app that has no theme here (the seasonal ones) gives the default.
export const resolveThemeId = (selectedId: string | null) =>
    THEMES.some(({ manifest }) => manifest.id === selectedId) ? selectedId as string : themes.default;

export const applyTheme = (id: string) => {
    const root = document.documentElement;
    const { manifest, variables } = THEMES.find((theme) => theme.manifest.id === id) ?? DEFAULT_THEME;
    let style = document.getElementById('theme');
    if (!style) {
        style = document.createElement('style');
        style.id = 'theme';
        document.head.appendChild(style);
    }
    style.textContent = `:root { ${Object.entries(variables).map(([name, value]) => `--${name}: ${value};`).join(' ')} }`;
    root.dataset.colorScheme = manifest.scheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', variables['background-color-primary']);
};

applyTheme(themes.default);

export default themes;
