import { useEffect, useState } from "react";
import API from "../services/api";
import { formatDateTime, installViewerProtections } from "../utils/security";

function ViewerModal({ content, onClose }) {
  const [viewerUrl, setViewerUrl] = useState("");
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cleanup;
    let objectUrl = "";

    const openProtectedContent = async () => {
      try {
        const { data } = await API.post(`/content/${content._id}/access-token`);
        const relativePath = data.streamUrl.replace("/api", "");
        const fileResponse = await API.get(relativePath, {
          responseType: "blob",
        });

        objectUrl = URL.createObjectURL(fileResponse.data);
        setViewerUrl(objectUrl);
      } catch (error) {
        setWarning(error.response?.data?.message || "Unable to open secure content.");
      } finally {
        setLoading(false);
      }
    };

    cleanup = installViewerProtections({ onWarning: setWarning });
    openProtectedContent();

    return () => {
      cleanup?.();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [content]);

  return (
    <div className="modal-backdrop">
      <div className="modal-panel">
        <div className="section-head">
          <div>
            <h2>{content.title}</h2>
            <p>
              Protected viewer • {content.contentType.toUpperCase()} • Last updated {formatDateTime(content.updatedAt)}
            </p>
          </div>
          <button className="ghost-button" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="viewer-banner">
          <span>Dynamic watermark: {content.viewerEmail || "Your signed session"}</span>
          <span>Download, copy, and right-click are discouraged and monitored.</span>
        </div>

        {warning ? <div className="alert warning">{warning}</div> : null}
        {loading ? <div className="panel">Preparing encrypted stream...</div> : null}

        {!loading && !viewerUrl && !warning ? (
          <div className="alert warning">The protected content stream is empty or unavailable.</div>
        ) : null}

        {!loading && viewerUrl && content.contentType === "video" ? (
          <div className="viewer-shell">
            <div className="watermark-layer">{content.viewerEmail}</div>
            <video
              className="secure-player"
              src={viewerUrl}
              controls
              controlsList="nodownload noplaybackrate"
              disablePictureInPicture
            />
          </div>
        ) : null}

        {!loading && viewerUrl && content.contentType === "pdf" ? (
          <div className="viewer-shell pdf-shell">
            <div className="watermark-layer">{content.viewerEmail}</div>
            <iframe title={content.title} src={viewerUrl} className="secure-frame" />
          </div>
        ) : null}

        {!loading && viewerUrl && content.contentType === "notes" ? (
          <div className="viewer-shell pdf-shell">
            <div className="watermark-layer">{content.viewerEmail}</div>
            <iframe title={content.title} src={viewerUrl} className="secure-frame" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default ViewerModal;

