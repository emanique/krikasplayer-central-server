// Copyright (C) 2026 KriKas (KriKas Player)

// The accounts of this server, for what the core does not do.

type Answer = Record<string, unknown>;

export const callAccounts = async (method: string, body: object): Promise<Answer> => {
    const response = await fetch(new URL(`/api/${method}`, window.location.href), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
    });
    if (!response.ok) {
        throw new Error(response.statusText || String(response.status));
    }

    const { result, error } = await response.json();
    if (error) {
        throw new Error(error.message);
    }

    return result;
};
