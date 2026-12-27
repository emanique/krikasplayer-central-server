// Copyright (C) 2017-2023 Smart code 203358507
// Changed for KriKas Player, 2026-12-27.

const React = require('react');
const PropTypes = require('prop-types');
const classnames = require('classnames');
const { useTranslation } = require('react-i18next');
const NavTabButton = require('./NavTabButton');
const styles = require('./styles');

// A name, the same in every language.
const APP_NAME = 'KriKas Player';

const VerticalNavBar = React.memo(React.forwardRef(({ className, selected, tabs }, ref) => {
    const { t } = useTranslation();
    return (
        <nav ref={ref} className={classnames(className, styles['vertical-nav-bar-container'])}>
            <a className={styles['brand']} href={'#/'} title={APP_NAME} tabIndex={-1} data-gamepad-skip>
                <img className={styles['symbol']} src={require('/assets/images/symbol.png')} alt={''} />
                <span className={styles['name']}>KriKas<span className={styles['second']}>Player</span></span>
            </a>
            {
                Array.isArray(tabs) ?
                    tabs.map((tab, index) => (
                        <NavTabButton
                            key={index}
                            className={styles['nav-tab-button']}
                            selected={tab.id === selected}
                            href={tab.href}
                            logo={tab.logo}
                            icon={tab.icon}
                            label={t(tab.label)}
                            onClick={tab.onClick}
                        />
                    ))
                    :
                    null
            }
        </nav>
    );
}));

VerticalNavBar.displayName = 'VerticalNavBar';

VerticalNavBar.propTypes = {
    className: PropTypes.string,
    selected: PropTypes.string,
    tabs: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string,
        label: PropTypes.string,
        logo: PropTypes.string,
        icon: PropTypes.string,
        href: PropTypes.string,
        onClick: PropTypes.func
    }))
};

module.exports = VerticalNavBar;
