import { useEffect, useState } from 'react';

const USER_ID_KEY = 'lynq-demo-user-id';

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function useUserId(): string | null {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let id = localStorage.getItem(USER_ID_KEY);

    if (!id) {
      id = generateUUID();
      localStorage.setItem(USER_ID_KEY, id);
    }

    setUserId(id);
  }, []);

  return userId;
}
