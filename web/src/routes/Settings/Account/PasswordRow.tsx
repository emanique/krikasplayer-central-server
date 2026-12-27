// Copyright (C) 2026 KriKas (KriKas Player)

import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from 'stremio/common';
import { callAccounts } from 'stremio/common/accounts';
import { Row, RowButton } from '../components';
import Field from '../ManageProfiles/ImportAccount/Field';
import styles from './Account.less';

const MIN_PASSWORD = 6;

type Props = {
    authKey: string,
};

const PasswordRow = ({ authKey }: Props) => {
    const { t } = useTranslation();
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [current, setCurrent] = useState('');
    const [next, setNext] = useState('');

    const toggle = useCallback(() => {
        setOpen((open) => !open);
        setCurrent('');
        setNext('');
    }, []);

    const onCurrent = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setCurrent(event.target.value), []);
    const onNext = useCallback((event: React.ChangeEvent<HTMLInputElement>) => setNext(event.target.value), []);

    const onSave = useCallback(async () => {
        try {
            if (next.length < MIN_PASSWORD) throw new Error(t('KK_PASSWORD_SHORT'));
            await callAccounts('changePassword', { authKey, password: current, newPassword: next });
            toast.show({ type: 'success', title: t('KK_PASSWORD_CHANGED'), timeout: 4000 });
            toggle();
        } catch (error) {
            toast.show({ type: 'error', title: t('SETTINGS_CHANGE_PASSWORD'), message: (error as Error).message, timeout: 4000 });
        }
    }, [authKey, current, next, toast, t, toggle]);

    return (
        <React.Fragment>
            <Row rowId={'password'} label={t('SETTINGS_CHANGE_PASSWORD')} description={t('KK_PASSWORD_HINT')} stackOnPhone={true}>
                <RowButton label={open ? t('BUTTON_CANCEL') : t('SETTINGS_CHANGE_PASSWORD')} onClick={toggle} />
            </Row>
            {
                open &&
                    <div className={styles['fields']}>
                        <Field label={t('KK_CURRENT_PASSWORD')} type={'password'} autoComplete={'current-password'} value={current} onChange={onCurrent} onSubmit={onSave} />
                        <Field label={t('KK_NEW_PASSWORD')} type={'password'} autoComplete={'new-password'} value={next} onChange={onNext} onSubmit={onSave} />
                        <RowButton variant={'primary'} label={t('SETTINGS_CHANGE_PASSWORD')} disabled={current === '' || next === ''} onClick={onSave} />
                    </div>
            }
        </React.Fragment>
    );
};

export default PasswordRow;
