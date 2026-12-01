"use client";

export default function Error() {
  return (
    <div className="adm-page">
      <h1 className="adm-h1">Panel trenutno ne radi</h1>
      <p className="adm-muted">Provjeri internet i pokušaj ponovno. Upiti s weba i dalje stižu na e-mail.</p>
      <div className="adm-stack">
        <button type="button" className="adm-btn" onClick={() => window.location.reload()}>Pokušaj ponovno</button>
      </div>
    </div>
  );
}
