// Copyright (C) 2026 KriKas (KriKas Player)

// Texts that stremio-translations does not have. The other languages show the English ones.

const EN = {
    KK_FEATURED: 'Featured',
    KK_THEME_DESC: 'Same themes as the KriKas Player app. The choice follows the account.',
    KK_SLOGAN: 'Your films, from your own server',
    KK_SLOGAN_2: 'Everything the server of the house keeps, on any screen of the network.',
    KK_ACCOUNT_LOCAL: 'The account stays on this server. It is not a Stremio account.',
    KK_HAVE_ACCOUNT: 'I already have an account',
    KK_NEW_ACCOUNT: 'Create an account',
    KK_PASSWORD_SHORT: 'The password needs at least 6 characters.',
    KK_CURRENT_PASSWORD: 'Current password',
    KK_NEW_PASSWORD: 'New password',
    KK_PASSWORD_CHANGED: 'Password changed. The other devices have to sign in again.',
    KK_PASSWORD_HINT: 'Changing it signs out the other devices.',
    KK_RESET_ASK: 'This server does not send emails. It writes a code to a file, and whoever runs the server gives it to you.',
    KK_RESET_CODE: 'Code',
    KK_RESET_FILE: 'The code is on the server, in the file {{file}}. It works for 30 minutes.',
    KK_RESET_GET_CODE: 'Create a code',
    KK_IMPORT_FILE: 'Bring in a file',
    KK_IMPORT_FILE_DESC: 'Adds the library and the add-ons of an exported file to this profile. Nothing is removed.',
    KK_IMPORT_FILE_BUTTON: 'Choose a file',
    KK_IMPORT_FILE_DONE: 'Added: {{items}} titles and {{addons}} add-ons.',
    KK_IMPORT_FILE_BAD: 'This file cannot be read.',
    KK_DELETE_DESC: 'Deletes the account, its profiles and their library from this server. It cannot be undone.',
    KK_IMPORT_LEAD: 'Sign in with the other account of this server.',
    KK_TRUST_SERVER: 'Secure connection to this server',
    KK_NOT_AFFILIATED: 'KriKas Player is compatible with Stremio add-ons. It is not affiliated with Stremio nor supported by it.'
};

const PT = {
    Board: 'Início',
    KK_FEATURED: 'Em destaque',
    KK_THEME_DESC: 'Os mesmos temas da app KriKas Player. A escolha acompanha a conta.',
    KK_SLOGAN: 'Os teus filmes, a partir do teu servidor',
    KK_SLOGAN_2: 'Tudo o que o servidor da casa guarda, em qualquer ecrã da rede.',
    KK_ACCOUNT_LOCAL: 'A conta fica neste servidor. Não é uma conta Stremio.',
    KK_HAVE_ACCOUNT: 'Já tenho conta',
    KK_NEW_ACCOUNT: 'Criar conta',
    KK_PASSWORD_SHORT: 'A palavra-passe precisa de pelo menos 6 caracteres.',
    KK_CURRENT_PASSWORD: 'Palavra-passe actual',
    KK_NEW_PASSWORD: 'Palavra-passe nova',
    KK_PASSWORD_CHANGED: 'Palavra-passe mudada. Os outros aparelhos têm de voltar a entrar.',
    KK_PASSWORD_HINT: 'Mudá-la termina a sessão nos outros aparelhos.',
    KK_RESET_ASK: 'Este servidor não envia emails. Escreve um código num ficheiro, e quem gere o servidor dá-to.',
    KK_RESET_CODE: 'Código',
    KK_RESET_FILE: 'O código está no servidor, no ficheiro {{file}}. Serve durante 30 minutos.',
    KK_RESET_GET_CODE: 'Criar código',
    KK_IMPORT_FILE: 'Trazer de um ficheiro',
    KK_IMPORT_FILE_DESC: 'Junta a biblioteca e os addons de um ficheiro exportado a este perfil. Não tira nada.',
    KK_IMPORT_FILE_BUTTON: 'Escolher ficheiro',
    KK_IMPORT_FILE_DONE: 'Juntos: {{items}} títulos e {{addons}} addons.',
    KK_IMPORT_FILE_BAD: 'Não é possível ler este ficheiro.',
    KK_DELETE_DESC: 'Apaga deste servidor a conta, os perfis e a biblioteca deles. Não se pode desfazer.',
    KK_IMPORT_LEAD: 'Entra com a outra conta deste servidor.',
    KK_TRUST_SERVER: 'Ligação segura a este servidor',
    KK_NOT_AFFILIATED: 'O KriKas Player é compatível com os addons do Stremio. Não é afiliado do Stremio nem tem o apoio dele.'
};

module.exports = {
    'en-US': EN,
    'pt-PT': PT,
    'pt-BR': PT
};
