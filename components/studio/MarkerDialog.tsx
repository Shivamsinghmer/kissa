import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { markerName } from "../../lib/placement/markers";

export function MarkerDialog({ hi, initial, onClose, onPreview }: {
  hi: boolean;
  initial: string;
  onClose: () => void;
  onPreview: (name: string) => void;
}) {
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
        <h2 id="marker-title">{hi ? "यहाँ क्या था?" : "What was here?"}</h2>
        <p>{hi ? "मॉडल की जगह एक निशान लगाएँ। बाद में इससे याद जोड़ सकते हैं।" : "Give it a name and a spot in the courtyard. Once you keep the marker, you can add a memory to it."}</p>
        <label>
          {hi ? "चीज़ का नाम" : "Object name"}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={hi ? "दादी की सिलाई मशीन" : "Dadi’s sewing machine"}
            dir="auto"
            maxLength={48}
            required
          />
        </label>
        <footer>
          <button type="button" onClick={onClose}>{hi ? "रद्द करें" : "Cancel"}</button>
          <button className="accent" disabled={!markerName.safeParse(name).success}>
            {hi ? "झलक देखें" : "Preview marker"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
