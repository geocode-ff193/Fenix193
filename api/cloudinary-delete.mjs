// Apaga fotos no Cloudinary. Só aceita admins com Grau 1 ou 6.
// Variáveis na Vercel: CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET
import crypto from 'node:crypto';

const CLOUD = 'darq3foje';
const PROJETO = 'fundacaofenix193';

async function podeApagar(idToken, apiKey) {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken })
    });
    const uid = (await r.json()).users?.[0]?.localId;
    if (!uid) return false;
    const a = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/admins/${uid}`,
        { headers: { Authorization: `Bearer ${idToken}` } });
    if (!a.ok) return false;
    const campo = (await a.json()).fields?.graus;
    const graus = campo ? (campo.arrayValue.values || []).map(v => Number(v.integerValue)) : [1];
    return graus.includes(1) || graus.includes(6);
}

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido' });
    const { CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
    if (!key || !secret) return res.status(500).json({ erro: 'Chaves do Cloudinary não configuradas na Vercel' });
    try {
        const { ids, firebaseKey } = req.body || {};
        const token = (req.headers.authorization || '').replace('Bearer ', '');
        if (!token || !(await podeApagar(token, firebaseKey))) return res.status(403).json({ erro: 'Sem permissão' });
        if (!Array.isArray(ids) || !ids.length || ids.length > 20 || !ids.every(i => typeof i === 'string' && i)) {
            return res.status(400).json({ erro: 'Lista de fotos inválida' });
        }
        const falhas = [];
        await Promise.all(ids.map(async public_id => {
            const timestamp = Math.floor(Date.now() / 1000);
            const assinatura = crypto.createHash('sha1')
                .update(`invalidate=true&public_id=${public_id}&timestamp=${timestamp}${secret}`).digest('hex');
            const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/destroy`, {
                method: 'POST',
                body: new URLSearchParams({ public_id, timestamp, invalidate: 'true', api_key: key, signature: assinatura })
            });
            const d = await r.json().catch(() => ({}));
            if (d.result !== 'ok' && d.result !== 'not found') falhas.push(public_id);
        }));
        return falhas.length ? res.status(502).json({ erro: `${falhas.length} foto(s) não apagada(s)`, falhas }) : res.status(200).json({ ok: true });
    } catch (e) {
        console.error(e);
        return res.status(500).json({ erro: 'Erro ao apagar fotos' });
    }
}
