import { useEffect, useRef, useState } from "react";
import { useApp } from "../i18n/AppProviders";
import { roomText } from "./roomText";
import { MapPin } from "lucide-react";
import { markerName } from "../../lib/placement/markers";

export function MarkerDialog({ hi, initial, onClose, onPreview }: {
  hi: boolean;
  initial: string;
  onClose: () => void;
  onPreview: (name: string) => void;
}) {
  const { lang, dir } = useApp();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(initial);
  useEffect(() => {
    const panel = dialog.current!;
    panel.showModal();
    panel.querySelector("input")?.select();
    return () => panel.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      dir={dir}
      className="marker-dialog"
      aria-labelledby="marker-title"
      onCancel={onClose}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <form onSubmit={(e) => {
        e.preventDefault();
        if (markerName.safeParse(name).success) onPreview(name);
      }}>
        <MapPin aria-hidden size={26} />
        <h2 id="marker-title">{roomText(hi ? "hi" : lang, "What was here?", "यहाँ क्या था?")}</h2>
        <p>{roomText(hi ? "hi" : lang, "Give it a name and a spot in the courtyard. Once you keep the marker, you can add a memory to it.", "मॉडल की जगह एक निशान लगाएँ। बाद में इससे याद जोड़ सकते हैं।")}</p>
        <label>
          {roomText(hi ? "hi" : lang, "Object name", "चीज़ का नाम")}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={roomText(hi ? "hi" : lang, "Dadi’s sewing machine", "दादी की सिलाई मशीन")}
            dir="auto"
            maxLength={48}
            required
          />
        </label>
        <footer>
          <button type="button" onClick={onClose}>{roomText(hi ? "hi" : lang, "Cancel", "रद्द करें")}</button>
          <button className="accent" disabled={!markerName.safeParse(name).success}>
            {roomText(hi ? "hi" : lang, "Preview marker", "झलक देखें")}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
