import React, { useCallback, useEffect, useRef, useState } from 'react';
import Group from '../components/Group';
import Row from '../components/Row';
import RowButton from '../components/RowButton';
import styles from './ServerConfig.less';

type Update = { supported: boolean, current: string, latest?: string | null, available?: boolean, state?: string | null };

const describe = (update: Update) => {
    if (update.state === 'requested') {
        return 'Pedida: está a começar.';
    }
    if (update.state === 'waiting') {
        return `A versão ${update.latest} instala-se sozinha quando ninguém estiver a ver. Para não esperar, carregue em Atualizar.`;
    }
    if (update.state?.startsWith('downloading')) {
        const done = update.state.split(' ')[1];
        return `A descarregar a versão ${update.latest}${done ? `: ${done}%` : ''}. O servidor continua a funcionar.`;
    }
    if (update.state === 'installing') {
        return 'A instalar. O servidor volta dentro de alguns minutos.';
    }
    if (update.state) {
        return `A última atualização falhou. Carregue em Atualizar para tentar outra vez (${update.state.replace(/^failed: /, '')}).`;
    }
    if (update.available) {
        return `Há a versão ${update.latest}. Instalada: ${update.current}.`;
    }
    return update.latest ? `Está atualizado (${update.current}).` : `Versão ${update.current}. Não foi possível ver se há outra.`;
};

/** Shown only on an installation that can update itself. */
const PackageUpdate = ({ base }: { base: string }) => {
    const [update, setUpdate] = useState<Update | null>(null);
    const [asking, setAsking] = useState(false);
    const [refused, setRefused] = useState<string | null>(null);

    const version = useRef<string | null>(null);

    const refresh = useCallback(async () => {
        const r = await fetch(`${base}/package-update`).catch(() => null);
        if (!r?.ok) return;
        const now: Update = await r.json();
        // This page came from the version before: the new server has its own.
        if (version.current !== null && version.current !== now.current && new URL(base, window.location.href).origin === window.location.origin) {
            window.location.reload();
            return;
        }
        version.current = now.current;
        setUpdate(now);
    }, [base]);

    useEffect(() => {
        refresh();
        const timer = setInterval(refresh, 5000);
        return () => clearInterval(timer);
    }, [refresh]);

    const install = useCallback(async () => {
        setAsking(false);
        const r = await fetch(`${base}/package-update`, { method: 'POST' }).catch(() => null);
        setRefused(r?.ok ? null : `O pedido de atualização não foi aceite (${r ? r.status : 'sem resposta'}).`);
        refresh();
    }, [base, refresh]);

    if (!update?.supported) return null;

    const busy = update.state === 'requested' || update.state === 'installing' || update.state?.startsWith('downloading');
    return (
        <React.Fragment>
            <Group>
                <Row label={'Atualização'} description={refused ?? describe(update)}>
                    {update.available && !busy && <RowButton label={'Atualizar'} variant={'primary'} onClick={() => setAsking(true)} />}
                </Row>
            </Group>
            {
                asking &&
                    <div className={styles['overlay']} onClick={() => setAsking(false)}>
                        <div className={styles['dialog']} onClick={(e) => e.stopPropagation()}>
                            <div className={styles['dialog-title']}>{`Atualizar para ${update.latest}?`}</div>
                            <p className={styles['dialog-text']}>A cache e as definições ficam. Começa já, mesmo que alguém esteja a ver ou a fazer legendas: o vídeo pára e o servidor volta dentro de alguns minutos.</p>
                            <div className={styles['dialog-actions']}>
                                <RowButton label={'Cancelar'} onClick={() => setAsking(false)} />
                                <RowButton label={'Atualizar'} variant={'primary'} onClick={install} />
                            </div>
                        </div>
                    </div>
            }
        </React.Fragment>
    );
};

export default PackageUpdate;
