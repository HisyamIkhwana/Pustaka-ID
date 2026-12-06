'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client.js';
import Modal from '@/components/Modal.jsx';
import Notice from '@/components/Notice.jsx';
import { Icon } from '@/components/icons.jsx';

export default function MaintenancePage() {
  const [preview, setPreview] = useState(null); // { count, olderThanDays }
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    try {
      setPreview(await api('/api/loans/purge'));
    } catch (e) {
      setNotice({ tone: 'error', text: e.message });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function purge() {
    setBusy(true);
    try {
      const data = await api('/api/loans/purge', { method: 'DELETE' });
      setNotice({ tone: 'success', text: `${data.deleted} transaksi lama dihapus.` });
      setConfirming(false);
      await load();
    } catch (e) {
      setNotice({ tone: 'error', text: e.message });
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight">Pemeliharaan data</h1>
        <p className="mt-1 text-tinta-muted">Hapus transaksi lama agar database tetap ringan.</p>
      </div>

      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <section className="card max-w-xl space-y-4 p-6">
        <h2 className="text-lg font-semibold">Hapus transaksi lama</h2>
        <p className="text-sm text-tinta-muted">
          Yang dihapus: transaksi berstatus dikembalikan yang sudah lebih dari {preview?.olderThanDays ?? 365} hari, termasuk catatan dendanya. Peminjaman aktif tidak disentuh.
        </p>
        <p className="font-display text-3xl font-bold">
          {preview ? preview.count : '…'}
          <span className="ml-2 font-sans text-base font-medium text-tinta-muted">transaksi siap dihapus</span>
        </p>
        <button type="button" className="btn btn-danger" disabled={!preview || preview.count === 0} onClick={() => setConfirming(true)}>
          <Icon name="trash" className="h-4 w-4" />
          Hapus transaksi lama
        </button>
      </section>

      {confirming && (
        <Modal
          title="Hapus transaksi lama?"
          onClose={() => setConfirming(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setConfirming(false)}>Batal</button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={purge}>
                {busy ? 'Menghapus…' : `Hapus ${preview.count} transaksi`}
              </button>
            </>
          }
        >
          <p>{preview.count} transaksi akan dihapus permanen dan tidak bisa dipulihkan.</p>
        </Modal>
      )}
    </div>
  );
}
