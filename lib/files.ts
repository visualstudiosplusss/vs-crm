// shortcut: PDFs stay in this browser (IndexedDB) and removed ones are not deleted, move them to file storage with the backend.
function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("vs-files", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("files", mode);
      const request = work(tx.objectStore("files"));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export const putFile = (id: string, file: Blob) => run("readwrite", (store) => store.put(file, id));
export const getFile = (id: string) => run<Blob | undefined>("readonly", (store) => store.get(id));
export const deleteFile = (id: string) => run("readwrite", (store) => store.delete(id));
export const clearFiles = () => run("readwrite", (store) => store.clear());

const MAX_MB = 25;

/** Why a file cannot be used as a proposal, or "" if it can. Checks the content, not just the name. */
export async function pdfProblem(file: File): Promise<string> {
  if (file.size > MAX_MB * 1024 * 1024) return `${file.name} is over ${MAX_MB} MB.`;
  const start = await file.slice(0, 5).text();
  return start === "%PDF-" ? "" : `${file.name} is not a PDF.`;
}
