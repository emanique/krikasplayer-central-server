// Changed for KriKas Player, 2026-12-27.

import React from 'react';
import { addonText } from 'stremio/common/appName';
import styles from './Item.less';
import Icon from '@stremio/stremio-icons/react';
import { Button } from 'stremio/components';
import Image from 'stremio/components/Image';

type Props = Addon & {
    handleUninstall: (addon: Addon) => void;
};

const Item = ({ handleUninstall, ...addon }: Props) => {
    return (
        <div key={addon.transportUrl} className={styles['item']}>
            <div className={styles['content']}>
                {
                    addon.manifest.logo ?
                        <Image
                            className={styles['icon']}
                            src={addon.manifest.logo}
                            alt={addonText(addon.manifest.name)}
                        />
                        :
                        <Icon className={styles['icon']} name={'addons'} />
                }
                <div className={styles['title']}>{addonText(addon.manifest.name)}</div>
            </div>
            {!addon.flags?.protected && (
                <Button
                    className={styles['action']}
                    onClick={() => handleUninstall(addon)}
                >
                    <Icon className={styles['icon']} name={'bin'} />
                </Button>
            )}
        </div>
    );
};

export default Item;
