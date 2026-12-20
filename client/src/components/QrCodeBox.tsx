import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QrCodeBoxProps {
  url: string;
  title?: string;
}

export const QrCodeBox: React.FC<QrCodeBoxProps> = ({ url, title = 'MazzaSorteos' }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: 250,
      margin: 2,
      errorCorrectionLevel: 'L',
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [url]);

  if (!dataUrl) return null;

  const downloadQr = () => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `QR_${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
    a.click();
  };

  return (
    <div style={{ textAlign: 'center', marginTop: 10 }}>
      <div className="ms-qr-box">
        <img
          src={dataUrl}
          alt="Código QR del sorteo"
          width={210}
          height={210}
          style={{ display: 'block', borderRadius: 8 }}
        />
      </div>
      <p style={{ margin: '6px 0 10px', fontSize: 12.5, color: 'var(--text-muted)' }}>
        Escanea con la cámara del celular para entrar al sorteo al instante
      </p>
      <button
        type="button"
        className="ms-btn ms-btn-light"
        style={{ padding: '7px 14px', fontSize: 13 }}
        onClick={downloadQr}
      >
        <Download size={14} />
        <span>Descargar QR</span>
      </button>
    </div>
  );
};
