/* Lê os documentos cadastrados no AkanniHUB (Firestore, coleção "transparency_docs"). */
window.carregarDocumentos = function () {
    var url = 'https://firestore.googleapis.com/v1/projects/fundacaofenix193/databases/(default)/documents/transparency_docs?pageSize=300&key=AIzaSyDJXiMyq4ncZb4neX5Rur71-l6adRZ7v3M';
    return fetch(url, { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
    }).then(function (res) {
        function texto(f, k) { return (f[k] && f[k].stringValue) || ''; }
        var itens = (res.documents || []).map(function (doc) {
            var f = doc.fields || {};
            var quando = (f.createdAt && f.createdAt.timestampValue) || '';
            return { nome: texto(f, 'nome'), categoria: texto(f, 'categoria'), link: texto(f, 'link'), data: quando.slice(0, 10) };
        });
        itens.sort(function (a, b) { return b.data.localeCompare(a.data); });
        return { itens: itens };
    });
};
