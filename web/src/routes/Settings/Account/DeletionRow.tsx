// Copyright (C) 2026 KriKas (KriKas Player)

import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from 'stremio/common';
import { callAccounts } from 'stremio/common/accounts';
import { Row, RowButton } from '../components';
import Field from '../ManageProfiles/ImportAccount/Field';
import styles from './Account.less';

type Props = {
    authKey: string,
    onDeleted: () => void,
};

const DeletionRow = ({ authKey, onDeleted }: Props) => {
    const { t } = useTranslation();
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState('');

    const toggle = useCallback(() => {
        setOpen((open) => !open);
        setPassword('');
    }, []);

    const onPassword = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setPassword(event.target.value), []);

    const onDelete = useCallback(async () => {
        try {
            await callAccounts('deleteUser', { authKey, password });
            onDeleted();
        } catch (error) {
            toast.show({ type: 'error', title: t('SETTINGS_DELETE_ACCOUNT'), message: (error as Error).message, timeout: 4000 });
        }
    }, [authKey, password, onDeleted, toast, t]);

    return (
        <React.Fragment>
            <Row rowId={'deletion'} label={t('SETTINGS_ACCOUNT_DELETION')} description={t('KK_DELETE_DESC')} stackOnPhone={true}>
                <RowButton variant={open ? undefined : 'danger'} label={open ? t('BUTTON_CANCEL') : t('SETTINGS_DELETE_ACCOUNT')} onClick={toggle} />
            </Row>
            {
                open &&
                    <div className={styles['fields']}>
                        <Field label={t('PASSWORD')} type={'password'} autoComplete={'current-password'} value={password} onChange={onPassword} onSubmit={onDelete} />
                        <RowButton variant={'danger'} label={t('SETTINGS_DELETE_ACCOUNT')} disabled={password === ''} onClick={onDelete} />
                    </div>
            }
        </React.Fragment>
    );
};

export default DeletionRow;
