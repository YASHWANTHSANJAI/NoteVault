// Picks the data backend: Firebase when env keys are set, otherwise a local demo store.
import { firebaseApi, firebaseConfigured } from './api.firebase.js';
import { demoApi } from './api.demo.js';

export const DEMO_MODE = !firebaseConfigured;
export const api = DEMO_MODE ? demoApi : firebaseApi;
