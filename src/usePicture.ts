import { useEffect, useState, type DragEvent } from 'react';

/** Pictures that are dropped on the page or pasted into it. Gives the handlers for the drop, and whether a file is above. */
export function usePicture(onPicture: (picture: File) => void) {
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const picture = event.clipboardData?.files[0];
      if (picture) onPicture(picture);
    };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, [onPicture]);

  const handlers = {
    onDragOver(event: DragEvent) {
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave(event: DragEvent) {
      // Moving over an element inside is not leaving.
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop(event: DragEvent) {
      event.preventDefault();
      setDragging(false);
      const picture = event.dataTransfer.files[0];
      if (picture) onPicture(picture);
    },
  };
  return { dragging, handlers };
}
