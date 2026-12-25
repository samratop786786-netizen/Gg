import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, logEvent } from 'firebase/analytics';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

let analyticsInstance: ReturnType<typeof getAnalytics> | null = null;
try {
  if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
    analyticsInstance = getAnalytics(app);
  }
} catch {
  analyticsInstance = null;
}

export const analytics = analyticsInstance;

export const logAnalyticsEvent = (eventName: string, params?: object) => {
  try {
    if (analytics) {
      logEvent(analytics, eventName, params);
    }
  } catch {
    // Ignore analytics errors when browser blocks third-party storage in iframes
  }
};
