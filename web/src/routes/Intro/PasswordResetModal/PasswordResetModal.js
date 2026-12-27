// Copyright (C) 2017-2023 Smart code 203358507
// Changed for KriKas Player, 2026-12-27.

const React = require('react');
const { useTranslation } = require('react-i18next');
const PropTypes = require('prop-types');
const { default: useRouteFocused } = require('stremio/common/useRouteFocused');
const { useToast } = require('stremio/common');
const { callAccounts } = require('stremio/common/accounts');
const { ModalDialog } = require('stremio/components');
const CredentialsTextInput = require('../CredentialsTextInput');
const styles = require('./styles');

const MIN_PASSWORD = 6;

const PasswordResetModal = ({ email, onCloseRequest }) => {
    const { t } = useTranslation();
    const toast = useToast();
    const routeFocused = useRouteFocused();
    const [error, setError] = React.useState('');
    const [file, setFile] = React.useState(null);
    const emailRef = React.useRef(null);
    const codeRef = React.useRef(null);
    const passwordRef = React.useRef(null);
    const requestCode = React.useCallback(() => {
        if (emailRef.current.value.length === 0 || !emailRef.current.validity.valid) {
            setError(t('INVALID_EMAIL'));
            return;
        }
        callAccounts('requestPasswordReset', { email: emailRef.current.value })
            .then(({ file }) => setFile(file))
            .catch(({ message }) => setError(message));
    }, []);
    const resetPassword = React.useCallback(() => {
        if (passwordRef.current.value.length < MIN_PASSWORD) {
            setError(t('KK_PASSWORD_SHORT'));
            return;
        }
        callAccounts('resetPassword', {
            email: emailRef.current.value,
            code: codeRef.current.value.trim(),
            newPassword: passwordRef.current.value
        })
            .then(() => {
                toast.show({ type: 'success', title: t('KK_PASSWORD_CHANGED'), timeout: 4000 });
                onCloseRequest();
            })
            .catch(({ message }) => setError(message));
    }, [onCloseRequest]);
    const onSubmit = file === null ? requestCode : resetPassword;
    const passwordResetModalButtons = React.useMemo(() => {
        return [
            {
                className: styles['cancel-button'],
                label: t('BUTTON_CANCEL'),
                props: {
                    onClick: onCloseRequest
                }
            },
            {
                label: file === null ? t('KK_RESET_GET_CODE') : t('SETTINGS_CHANGE_PASSWORD'),
                props: {
                    onClick: onSubmit
                }
            }
        ];
    }, [onCloseRequest, onSubmit, file]);
    const clearError = React.useCallback(() => {
        setError('');
    }, []);
    React.useEffect(() => {
        if (routeFocused) {
            (file === null ? emailRef : codeRef).current.focus();
        }
    }, [routeFocused, file]);
    return (
        <ModalDialog className={styles['password-reset-modal-container']} title={t('PASSWORD_RESET')} buttons={passwordResetModalButtons} onCloseRequest={onCloseRequest}>
            <div className={styles['hint']}>{file === null ? t('KK_RESET_ASK') : t('KK_RESET_FILE', { file })}</div>
            <CredentialsTextInput
                ref={emailRef}
                className={styles['credentials-text-input']}
                type={'email'}
                name={'email'}
                autoComplete={'username'}
                placeholder={t('EMAIL')}
                defaultValue={typeof email === 'string' ? email : ''}
                readOnly={file !== null}
                onChange={clearError}
                onSubmit={onSubmit}
            />
            {
                file !== null ?
                    <React.Fragment>
                        <CredentialsTextInput
                            ref={codeRef}
                            className={styles['credentials-text-input']}
                            type={'text'}
                            name={'code'}
                            autoComplete={'one-time-code'}
                            placeholder={t('KK_RESET_CODE')}
                            onChange={clearError}
                            onSubmit={onSubmit}
                        />
                        <CredentialsTextInput
                            ref={passwordRef}
                            className={styles['credentials-text-input']}
                            type={'password'}
                            name={'new-password'}
                            autoComplete={'new-password'}
                            placeholder={t('KK_NEW_PASSWORD')}
                            onChange={clearError}
                            onSubmit={onSubmit}
                        />
                    </React.Fragment>
                    :
                    null
            }
            {
                error.length > 0 ?
                    <div className={styles['error-message']}>{error}</div>
                    :
                    null
            }
        </ModalDialog>
    );
};

PasswordResetModal.propTypes = {
    email: PropTypes.string,
    onCloseRequest: PropTypes.func
};

module.exports = PasswordResetModal;
