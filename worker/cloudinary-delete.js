// Apaga fotos no Cloudinary. Só aceita admins com Grau 1 ou 6.
// Variáveis no Cloudflare: CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET
const resposta = (corpo, status = 200) => Response.json(corpo, { status });

async function sha1(texto) {
    const hash = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(texto));
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const CLOUD = 'darq3foje';
const PROJETO = 'fundacaofenix193';

async function podeApagar(idToken, apiKey, origem) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Referer: `${origem}/` }, body: JSON.stringify({ idToken })
    });
    const uid = (await r.json()).users?.[0]?.localId;
    if (!uid) return false;
    const a = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/admins/${uid}`,
        { headers: { Authorization: `Bearer ${idToken}`, Referer: `${origem}/` } });
    if (!a.ok) return false;
    const campo = (await a.json()).fields?.graus;
    const graus = campo ? (campo.arrayValue.values || []).map(v => Number(v.integerValue)) : [1];
    return graus.includes(1) || graus.includes(6);
}

export async function apagarFotos(request, env) {
    if (request.method !== 'POST') return resposta({ erro: 'Método não permitido' }, 405);
    const { CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = env;
    if (!key || !secret) return resposta({ erro: 'Chaves do Cloudinary não configuradas no Cloudflare' }, 500);
    try {
        const { ids } = await request.json();
        const token = (request.headers.get('authorization') || '').replace('Bearer ', '');
        if (!token || !(await podeApagar(token, env.FIREBASE_API_KEY, env.SITE_ORIGIN))) return resposta({ erro: 'Sem permissão' }, 403);
        if (!Array.isArray(ids) || !ids.length || ids.length > 20 || !ids.every(i => typeof i === 'string' && i)) {
            return resposta({ erro: 'Lista de fotos inválida' }, 400);
        }
        const falhas = [];
        await Promise.all(ids.map(async public_id => {
            const timestamp = Math.floor(Date.now() / 1000);
            const assinatura = await sha1(`invalidate=true&public_id=${public_id}&timestamp=${timestamp}${secret}`);
            const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/destroy`, {
                method: 'POST',
                body: new URLSearchParams({ public_id, timestamp, invalidate: 'true', api_key: key, signature: assinatura })
            });
            const d = await r.json().catch(() => ({}));
            if (d.result !== 'ok' && d.result !== 'not found') falhas.push(public_id);
        }));
        return falhas.length ? resposta({ erro: `${falhas.length} foto(s) não apagada(s)`, falhas }, 502) : resposta({ ok: true }, 200);
    } catch (e) {
        console.error(e);
        return resposta({ erro: 'Erro ao apagar fotos' }, 500);
    }
}
