import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  OAuthProvider,
  TwitterAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ADMIN_EMAILS,
  AbroadMorningReport,
  AnnouncementModule,
  ChatMessage,
  ChatThread,
  CourierPresence,
  JobCompletionRecord,
  JobItem,
  JobNotificationItem,
  MtcOsAgentItem,
  NormalizedAbroadOffer,
  PaymentEventItem,
  ProposalStatus,
  PublicProfileSummary,
  ReviewItem,
  SocialAuthProviderId,
  UserProfileDoc,
} from '../types/jobs';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export function buildDefaultUserProfile(
  user: User,
  preferredRole: AnnouncementModule = 'DAM_PRACE'
): UserProfileDoc {
  const safeName = (user.displayName || user.email?.split('@')[0] || 'Użytkownik MTC').slice(0, 80);
  const providerId = (user.providerData?.[0]?.providerId || 'google.com').slice(0, 40);

  return {
    uid: user.uid,
    displayName: safeName,
    email: (user.email || '').slice(0, 160),
    photoURL: (user.photoURL || '').slice(0, 500),
    phone: '',
    city: 'Olkusz',
    activeRole: preferredRole,
    providerId,
    damPrace: {
      companyOrName: safeName,
      bio: 'Szukam sprawdzonych lokalnych wykonawców do szybkich napraw i prac.',
      defaultCity: 'Olkusz',
      preferredContact: 'Czat w aplikacji',
    },
    szukamPracy: {
      headline: 'Pomoc lokalna, montaż i drobne naprawy',
      skillsText: 'Skręcanie mebli, drobne naprawy, prace porządkowe',
      hourlyRatePln: 50,
      availability: 'Po 16:00 i weekendy',
      bio: 'Chętnie podejmę zlecenia i dodatkowe zajęcia w okolicy w czasie wolnym.',
      availableNow: true,
    },
  };
}

function sanitizeUserProfile(profile: UserProfileDoc): UserProfileDoc {
  return {
    uid: profile.uid.slice(0, 128),
    displayName: (profile.displayName.trim() || 'Użytkownik MTC').slice(0, 80),
    email: profile.email.trim().slice(0, 160),
    photoURL: profile.photoURL.trim().slice(0, 500),
    phone: profile.phone.trim().slice(0, 24),
    city: (profile.city.trim() || 'Olkusz').slice(0, 60),
    activeRole: profile.activeRole,
    providerId: (profile.providerId || 'google.com').slice(0, 40),
    damPrace: {
      companyOrName: profile.damPrace.companyOrName.trim().slice(0, 80),
      bio: profile.damPrace.bio.trim().slice(0, 400),
      defaultCity: (profile.damPrace.defaultCity.trim() || 'Olkusz').slice(0, 60),
      preferredContact: (profile.damPrace.preferredContact.trim() || 'Czat w aplikacji').slice(0, 60),
    },
    szukamPracy: {
      headline: profile.szukamPracy.headline.trim().slice(0, 120),
      skillsText: profile.szukamPracy.skillsText.trim().slice(0, 200),
      hourlyRatePln: Math.min(10000, Math.max(0, Number(profile.szukamPracy.hourlyRatePln) || 0)),
      availability: profile.szukamPracy.availability.trim().slice(0, 80),
      bio: profile.szukamPracy.bio.trim().slice(0, 400),
      availableNow: Boolean(profile.szukamPracy.availableNow),
    },
  };
}

export async function signInWithSocialProvider(providerKey: SocialAuthProviderId): Promise<User> {
  let provider;
  switch (providerKey) {
    case 'google': {
      const gp = new GoogleAuthProvider();
      gp.setCustomParameters({ prompt: 'select_account' });
      provider = gp;
      break;
    }
    case 'microsoft': {
      const mp = new OAuthProvider('microsoft.com');
      mp.setCustomParameters({ prompt: 'select_account' });
      provider = mp;
      break;
    }
    case 'facebook':
      provider = new FacebookAuthProvider();
      break;
    case 'apple':
      provider = new OAuthProvider('apple.com');
      break;
    case 'twitter':
      provider = new TwitterAuthProvider();
      break;
  }

  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export function formatAuthErrorPolish(error: unknown, providerKey: SocialAuthProviderId): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Logowanie zostało przerwane przed zakończeniem.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Przeglądarka zablokowała okno logowania. Zezwól na wyskakujące okna i spróbuj ponownie.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'Ten adres e-mail jest już połączony z innym dostawcą (np. Google). Zaloguj się przez Google.';
  }
  if (code === 'auth/operation-not-allowed') {
    const providerLabel =
      providerKey === 'microsoft'
        ? 'Microsoft (Hotmail / Outlook)'
        : providerKey === 'facebook'
          ? 'Facebook'
          : providerKey === 'apple'
            ? 'Apple'
            : providerKey === 'twitter'
              ? 'X (Twitter)'
              : 'Google';
    return `Dostawca ${providerLabel} nie jest jeszcze aktywowany w Firebase Console (Authentication → Sign-in method). Użyj logowania Google lub włącz go w panelu Firebase.`;
  }
  return 'Nie udało się zalogować. Spróbuj ponownie lub skorzystaj z logowania Google.';
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName?.trim();
  if (cleanName) {
    try {
      await updateProfile(result.user, { displayName: cleanName.slice(0, 80) });
    } catch {
      // Non-fatal profile name update
    }
  }
  try {
    await sendEmailVerification(result.user);
  } catch {
    // Non-fatal verification email trigger
  }
  return result.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export function formatEmailAuthErrorPolish(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  if (code === 'auth/invalid-email') {
    return 'Podaj poprawny adres e-mail.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Ten adres e-mail jest już zarejestrowany. Zaloguj się lub użyj przycisku Google.';
  }
  if (code === 'auth/weak-password') {
    return 'Hasło jest za słabe — wpisz minimum 6 znaków.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Nieprawidłowy e-mail lub hasło.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Zbyt wiele prób logowania. Odczekaj chwilę i spróbuj ponownie.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Logowanie/rejestracja e-mail/hasło wymaga włączenia w Firebase Console (Authentication → Sign-in method → Email/Password). Możesz od razu użyć Google.';
  }
  return 'Nie udało się uwierzytelnić. Sprawdź dane i spróbuj ponownie.';
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function loadOrCreateUserProfile(
  user: User,
  preferredRole: AnnouncementModule
): Promise<UserProfileDoc> {
  const path = `userProfiles/${user.uid}`;
  const ref = doc(db, 'userProfiles', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfileDoc;
      return sanitizeUserProfile(data);
    }
    const fresh = sanitizeUserProfile(buildDefaultUserProfile(user, preferredRole));
    if (user.emailVerified) {
      await setDoc(ref, {
        ...fresh,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await syncPublicProfile(fresh);
    }
    return fresh;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncPublicProfile(profile: UserProfileDoc): Promise<void> {
  const clean = sanitizeUserProfile(profile);
  const path = `publicProfiles/${clean.uid}`;
  try {
    await setDoc(doc(db, 'publicProfiles', clean.uid), {
      uid: clean.uid,
      visibility: 'PUBLIC',
      displayName: clean.displayName,
      photoURL: clean.photoURL,
      city: clean.city,
      activeRole: clean.activeRole,
      headline:
        clean.activeRole === 'SZUKAM_ZAJECIA'
          ? clean.szukamPracy.headline
          : clean.damPrace.companyOrName,
      skillsText: clean.szukamPracy.skillsText,
      hourlyRatePln: clean.szukamPracy.hourlyRatePln,
      availability: clean.szukamPracy.availability,
      availableNow: clean.szukamPracy.availableNow,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserProfile(profile: UserProfileDoc): Promise<UserProfileDoc> {
  const clean = sanitizeUserProfile(profile);
  const path = `userProfiles/${clean.uid}`;
  const ref = doc(db, 'userProfiles', clean.uid);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        displayName: clean.displayName,
        email: clean.email,
        photoURL: clean.photoURL,
        phone: clean.phone,
        city: clean.city,
        activeRole: clean.activeRole,
        providerId: clean.providerId,
        damPrace: clean.damPrace,
        szukamPracy: clean.szukamPracy,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await syncPublicProfile(clean);
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishCourierPresence(
  uid: string,
  displayName: string,
  city: string,
  lat: number,
  lng: number
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    throw new Error('Wymagane jest zalogowane i zweryfikowane konto kuriera.');
  }
  const safeLat = Math.round(lat * 1000) / 1000;
  const safeLng = Math.round(lng * 1000) / 1000;
  await setDoc(doc(db, 'courierPresence', uid), {
    uid,
    displayName: (displayName.trim() || 'Kurier MTC').slice(0, 80),
    city: (city.trim() || 'Lokalizacja w pobliżu').slice(0, 60),
    lat: safeLat,
    lng: safeLng,
    active: true,
    expiresAt: Timestamp.fromMillis(Date.now() + 2 * 60 * 1000),
    updatedAt: serverTimestamp(),
  });
}

export async function clearCourierPresence(uid: string): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  try {
    await deleteDoc(doc(db, 'courierPresence', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `courierPresence/${uid}`);
  }
}

export function subscribeToCourierPresence(
  onUpdate: (couriers: CourierPresence[]) => void,
  onError?: (error: Error) => void
): () => void {
  // A small time buffer lets Firestore prove the query is stricter than request.time.
  const activeQuery = query(
    collection(db, 'courierPresence'),
    where('active', '==', true),
    where('expiresAt', '>', Timestamp.fromMillis(Date.now() + 5000)),
    limit(100)
  );
  let latest: CourierPresence[] = [];
  const publishFreshOnly = () => {
    onUpdate(latest.filter((c) => c.expiresAtMs > Date.now()));
  };
  const unsubscribe = onSnapshot(activeQuery, (snap) => {
    latest = snap.docs.map((d) => {
      const data = d.data();
      const expiresAt = data.expiresAt as { toMillis?: () => number } | undefined;
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'Kurier MTC'),
        city: String(data.city || 'W pobliżu'),
        lat: Number(data.lat),
        lng: Number(data.lng),
        expiresAtMs: expiresAt?.toMillis?.() ?? 0,
      };
    }).filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng));
    publishFreshOnly();
  }, (error) => onError?.(error));
  const expiryTimer = setInterval(publishFreshOnly, 10000);
  return () => {
    unsubscribe();
    clearInterval(expiryTimer);
  };
}

export async function fetchPublicProfilesFromFirestore(): Promise<PublicProfileSummary[]> {
  const path = 'publicProfiles';
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('visibility', '==', 'PUBLIC'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'Użytkownik MTC'),
        photoURL: String(data.photoURL || ''),
        city: String(data.city || 'Olkusz'),
        activeRole:
          data.activeRole === 'SZUKAM_ZAJECIA' ? 'SZUKAM_ZAJECIA' : 'DAM_PRACE',
        headline: String(data.headline || ''),
        hourlyRatePln: Number(data.hourlyRatePln ?? 0),
        availableNow: Boolean(data.availableNow),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminUserProfilesFromFirestore(): Promise<UserProfileDoc[]> {
  const path = 'userProfiles';
  try {
    const q = query(collection(db, 'userProfiles'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => sanitizeUserProfile(d.data() as UserProfileDoc));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPublicJobsFromFirestore(): Promise<JobItem[]> {
  const path = 'jobs';
  try {
    const q = query(
      collection(db, 'jobs'),
      where('visibility', '==', 'PUBLIC'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
        assigneeUid: data.assigneeUid ? String(data.assigneeUid) : undefined,
        moduleType: (data.moduleType === 'SZUKAM_ZAJECIA'
          ? 'SZUKAM_ZAJECIA'
          : 'DAM_PRACE') as AnnouncementModule,
        title: String(data.title || ''),
        city: String(data.city || 'Olkusz'),
        distanceKm: Number(data.distanceKm ?? 1.5),
        tag: String(data.tag || ''),
        whenLabel: String(data.whenLabel || 'Dziś'),
        priceLabel: String(data.priceLabel || ''),
        baseAmountPln: Number(data.baseAmountPln ?? 100),
        finalizedAmountPln:
          typeof data.finalizedAmountPln === 'number' ? data.finalizedAmountPln : undefined,
        blikSupportText: String(data.blikSupportText || 'BLIK / SMS'),
        status: (data.status || 'OPEN') as JobItem['status'],
        autoDeleteOnComplete:
          typeof data.autoDeleteOnComplete === 'boolean' ? data.autoDeleteOnComplete : true,
        frozenReason: data.frozenReason ? String(data.frozenReason) : undefined,
        isUserPosted: Boolean(
          auth.currentUser?.uid && data.ownerUid === auth.currentUser.uid
        ),
        counterpartyName: String(data.counterpartyName || 'Użytkownik MTC'),
        counterpartyRole:
          data.counterpartyRole === 'Wykonawca' ? 'Wykonawca' : 'Zleceniodawca',
        pinX: '54%',
        pinY: '42%',
        pinBadge: String(data.pinBadge || ''),
        pinColor:
          data.pinColor === 'emerald' || data.pinColor === 'blue' ? data.pinColor : 'amber',
        lat: Number(data.lat ?? 50.2812),
        lng: Number(data.lng ?? 19.5597),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createJobInFirestore(job: JobItem, ownerUid: string): Promise<void> {
  const safeId = job.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `jobs/${safeId}`;
  try {
    await setDoc(doc(db, 'jobs', safeId), {
      id: safeId,
      ownerUid: ownerUid.slice(0, 128),
      assigneeUid: '',
      visibility: 'PUBLIC',
      moduleType: job.moduleType,
      title: job.title.slice(0, 120),
      city: job.city.slice(0, 60),
      distanceKm: Math.min(500, Math.max(0, job.distanceKm)),
      tag: job.tag.slice(0, 80),
      whenLabel: job.whenLabel.slice(0, 60),
      priceLabel: job.priceLabel.slice(0, 60),
      baseAmountPln: Math.min(100000, Math.max(1, job.baseAmountPln)),
      blikSupportText: job.blikSupportText.slice(0, 40),
      status: 'OPEN',
      autoDeleteOnComplete: job.autoDeleteOnComplete !== false,
      frozenReason: '',
      counterpartyName: job.counterpartyName.slice(0, 80),
      counterpartyRole: job.counterpartyRole,
      pinBadge: job.pinBadge.slice(0, 60),
      pinColor: job.pinColor,
      lat: job.lat,
      lng: job.lng,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJobInFirestore(
  jobId: string,
  fields: Record<string, unknown>
): Promise<void> {
  const safeId = jobId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `jobs/${safeId}`;
  try {
    await updateDoc(doc(db, 'jobs', safeId), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteJobInFirestore(jobId: string): Promise<void> {
  const safeId = jobId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `jobs/${safeId}`;
  try {
    await deleteDoc(doc(db, 'jobs', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicReviewsFromFirestore(): Promise<ReviewItem[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, 'reviews'),
      where('visibility', '==', 'PUBLIC'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        jobId: String(data.jobId || ''),
        jobTitle: String(data.jobTitle || ''),
        partyRole:
          data.partyRole === 'WORKER_TO_CLIENT' ? 'WORKER_TO_CLIENT' : 'CLIENT_TO_WORKER',
        authorUid: data.authorUid ? String(data.authorUid) : undefined,
        authorName: String(data.authorName || ''),
        targetName: String(data.targetName || ''),
        rating: Number(data.rating ?? 5),
        comment: String(data.comment || ''),
        createdAt:
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? (data.createdAt.toDate() as Date).toLocaleDateString('pl-PL', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })
            : 'Zapisano w chmurze',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReviewInFirestore(
  review: ReviewItem,
  authorUid: string
): Promise<void> {
  const safeId = review.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `reviews/${safeId}`;
  try {
    await setDoc(doc(db, 'reviews', safeId), {
      id: safeId,
      jobId: review.jobId.slice(0, 128),
      jobTitle: review.jobTitle.slice(0, 120),
      partyRole: review.partyRole,
      authorUid: authorUid.slice(0, 128),
      authorName: review.authorName.slice(0, 80),
      targetName: review.targetName.slice(0, 80),
      rating: Math.min(5, Math.max(1, Math.round(review.rating))),
      comment: review.comment.slice(0, 500),
      visibility: 'PUBLIC',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchNotificationsFromFirestore(
  uid: string,
  adminMode: boolean
): Promise<JobNotificationItem[]> {
  const path = 'notifications';
  try {
    const q = adminMode
      ? query(collection(db, 'notifications'), limit(40))
      : query(
          collection(db, 'notifications'),
          where('recipientUid', 'in', [uid, 'ALL']),
          limit(40)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        authorUid: data.authorUid ? String(data.authorUid) : undefined,
        recipientUid: String(data.recipientUid || 'ALL'),
        targetRole:
          data.targetRole === 'DAM_PRACE' || data.targetRole === 'SZUKAM_ZAJECIA'
            ? data.targetRole
            : 'ALL',
        type: (data.type || 'SYSTEM') as JobNotificationItem['type'],
        title: String(data.title || ''),
        body: String(data.body || ''),
        jobId: data.jobId ? String(data.jobId) : undefined,
        city: data.city ? String(data.city) : undefined,
        isRead: Boolean(data.isRead),
        createdAt: 'Na żywo',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNotificationInFirestore(
  notif: JobNotificationItem,
  authorUid: string
): Promise<void> {
  const safeId = notif.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `notifications/${safeId}`;
  try {
    await setDoc(doc(db, 'notifications', safeId), {
      id: safeId,
      authorUid: authorUid.slice(0, 128),
      recipientUid: (notif.recipientUid || 'ALL').slice(0, 128),
      targetRole: notif.targetRole,
      type: notif.type,
      title: notif.title.slice(0, 120),
      body: notif.body.slice(0, 300),
      jobId: (notif.jobId || '').slice(0, 128),
      city: (notif.city || '').slice(0, 60),
      isRead: Boolean(notif.isRead),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markNotificationReadInFirestore(notifId: string): Promise<void> {
  const safeId = notifId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `notifications/${safeId}`;
  try {
    await updateDoc(doc(db, 'notifications', safeId), {
      isRead: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPaymentEventInFirestore(
  event: PaymentEventItem,
  uid: string
): Promise<void> {
  const safeId = event.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `paymentEvents/${safeId}`;
  try {
    await setDoc(doc(db, 'paymentEvents', safeId), {
      id: safeId,
      uid: uid.slice(0, 128),
      payerName: (event.payerName || 'Użytkownik MTC').slice(0, 80),
      method: event.method,
      providerLabel: event.providerLabel.slice(0, 80),
      amountPln: Math.min(100000, Math.max(1, Number(event.amountPln) || 5)),
      jobId: (event.jobId || '').slice(0, 128),
      jobTitle: (event.jobTitle || '').slice(0, 120),
      status: event.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPaymentEventsFromFirestore(
  uid: string,
  adminMode: boolean
): Promise<PaymentEventItem[]> {
  const path = 'paymentEvents';
  try {
    const q = adminMode
      ? query(collection(db, 'paymentEvents'), limit(50))
      : query(collection(db, 'paymentEvents'), where('uid', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        uid: data.uid ? String(data.uid) : undefined,
        payerName: String(data.payerName || 'Użytkownik MTC'),
        method: data.method as PaymentEventItem['method'],
        providerLabel: String(data.providerLabel || 'BLIK'),
        amountPln: Number(data.amountPln ?? 5),
        jobId: data.jobId ? String(data.jobId) : undefined,
        jobTitle: data.jobTitle ? String(data.jobTitle) : undefined,
        status: data.status === 'PENDING_SMS' ? 'PENDING_SMS' : 'CONFIRMED',
        createdAt: 'Zapisano w chmurze',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createJobCompletionInFirestore(
  record: JobCompletionRecord,
  completedByUid: string
): Promise<void> {
  const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `jobCompletions/${safeId}`;
  try {
    await setDoc(doc(db, 'jobCompletions', safeId), {
      id: safeId,
      jobId: record.jobId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128),
      jobTitle: record.jobTitle.slice(0, 120),
      moduleType: record.moduleType,
      amountPln: Math.min(100000, Math.max(1, Number(record.amountPln) || 100)),
      city: (record.city || 'Olkusz').slice(0, 60),
      completedByUid: completedByUid.slice(0, 128),
      autoDeleted: Boolean(record.autoDeleted),
      visibility: 'PUBLIC',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchJobCompletionsFromFirestore(): Promise<JobCompletionRecord[]> {
  const path = 'jobCompletions';
  try {
    const q = query(
      collection(db, 'jobCompletions'),
      where('visibility', '==', 'PUBLIC'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        jobId: String(data.jobId || ''),
        jobTitle: String(data.jobTitle || ''),
        moduleType:
          data.moduleType === 'SZUKAM_ZAJECIA' ? 'SZUKAM_ZAJECIA' : 'DAM_PRACE',
        amountPln: Number(data.amountPln ?? 0),
        city: String(data.city || 'Olkusz'),
        completedByUid: data.completedByUid ? String(data.completedByUid) : undefined,
        autoDeleted: Boolean(data.autoDeleted),
        createdAt: 'Zrealizowane',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMtcOsAgentsFromFirestore(): Promise<MtcOsAgentItem[]> {
  const path = 'mtcOsAgents';
  try {
    const q = query(collection(db, 'mtcOsAgents'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        name: String(data.name || ''),
        scope: data.scope as MtcOsAgentItem['scope'],
        status: data.status === 'PAUSED' ? 'PAUSED' : 'ACTIVE',
        mode: data.mode === 'SUPERVISED' ? 'SUPERVISED' : 'AUTO',
        tasksHandled: Number(data.tasksHandled ?? 0),
        description: String(data.description || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMtcOsAgentInFirestore(agent: MtcOsAgentItem): Promise<void> {
  const safeId = agent.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `mtcOsAgents/${safeId}`;
  try {
    await setDoc(doc(db, 'mtcOsAgents', safeId), {
      id: safeId,
      name: agent.name.slice(0, 80),
      scope: agent.scope,
      status: agent.status,
      mode: agent.mode,
      tasksHandled: Math.min(10000000, Math.max(0, Math.round(agent.tasksHandled))),
      description: agent.description.slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAbroadOffersFromFirestore(): Promise<NormalizedAbroadOffer[]> {
  const path = 'abroadOffers';
  try {
    const q = query(
      collection(db, 'abroadOffers'),
      where('visibility', '==', 'PUBLIC'),
      limit(140)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          title: String(data.title || ''),
          country_code: (data.country_code || 'DE') as NormalizedAbroadOffer['country_code'],
          location: String(data.location || ''),
          salary_raw: String(data.salary_raw || ''),
          currency: (data.currency || 'EUR') as NormalizedAbroadOffer['currency'],
          source_label: String(data.source_label || ''),
          source_url: String(data.source_url || ''),
          updated_at: String(data.updated_at || ''),
          is_active: Boolean(data.is_active),
        };
      })
      .filter((o) => o.is_active && ['DE', 'NL', 'SE', 'NO'].includes(o.country_code));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAbroadSyncToFirestore(
  offers: NormalizedAbroadOffer[],
  report: AbroadMorningReport
): Promise<void> {
  const safeReportId = report.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const reportPath = `abroadSyncReports/${safeReportId}`;
  try {
    await setDoc(doc(db, 'abroadSyncReports', safeReportId), {
      id: safeReportId,
      sync_mode: 'FOREIGN_ONLY_DE_NL_SE_NO',
      schedule_label: report.schedule_label.slice(0, 80),
      warsaw_date: report.warsaw_date.slice(0, 20),
      updated_at: report.updated_at.slice(0, 60),
      active_de: Math.max(0, report.active_by_country.DE),
      active_nl: Math.max(0, report.active_by_country.NL),
      active_se: Math.max(0, report.active_by_country.SE),
      active_no: Math.max(0, report.active_by_country.NO),
      total_active: Math.max(0, report.total_active),
      added_today: Math.max(0, report.added_today),
      deactivated_or_removed: Math.max(0, report.deactivated_or_removed),
      skipped_domestic_or_local: Math.max(0, report.skipped_domestic_or_local),
      visibility: 'PUBLIC',
      syncedAt: serverTimestamp(),
    });

    const capped = offers.slice(0, 40);
    await Promise.all(
      capped.map((offer) => {
        const safeOfferId = offer.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
        return setDoc(doc(db, 'abroadOffers', safeOfferId), {
          id: safeOfferId,
          title: (offer.title || 'Oferta zagraniczna').slice(0, 140),
          country_code: offer.country_code,
          location: (offer.location || offer.country_code).slice(0, 80),
          salary_raw: (offer.salary_raw || 'Wg oferty').slice(0, 80),
          currency: offer.currency,
          source_label: (offer.source_label || 'Źródło zagraniczne').slice(0, 80),
          source_url: offer.source_url.slice(0, 500),
          updated_at: offer.updated_at.slice(0, 60),
          is_active: Boolean(offer.is_active),
          visibility: 'PUBLIC',
          syncedAt: serverTimestamp(),
        });
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reportPath);
  }
}

export async function ensureJobChatMetaInFirestore(
  job: JobItem,
  currentUid: string,
  meta?: {
    negotiationStatus?: 'NEGOTIATING' | 'FINALIZED';
    agreedAmountPln?: number;
    timingStatus?: 'NEGOTIATING' | 'FINALIZED';
    agreedTimingLabel?: string;
  }
): Promise<void> {
  const safeJobId = job.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `jobChats/${safeJobId}`;
  const ref = doc(db, 'jobChats', safeJobId);
  try {
    const snap = await getDoc(ref);
    const ownerUid = (job.ownerUid || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
    const assigneeUid = (
      job.assigneeUid ||
      (ownerUid && ownerUid !== currentUid ? currentUid : '')
    )
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 128);

    if (!snap.exists()) {
      await setDoc(ref, {
        jobId: safeJobId,
        ownerUid: ownerUid || currentUid.slice(0, 128),
        assigneeUid,
        negotiationStatus: meta?.negotiationStatus || 'NEGOTIATING',
        agreedAmountPln: Math.min(100000, Math.max(0, Number(meta?.agreedAmountPln ?? job.baseAmountPln))),
        timingStatus: meta?.timingStatus || 'NEGOTIATING',
        agreedTimingLabel: (meta?.agreedTimingLabel || job.whenLabel || '').slice(0, 80),
        updatedAt: serverTimestamp(),
      });
    } else if (meta) {
      const existingData = snap.data();
      await updateDoc(ref, {
        assigneeUid: existingData.assigneeUid || assigneeUid,
        negotiationStatus: meta.negotiationStatus ?? existingData.negotiationStatus ?? 'NEGOTIATING',
        agreedAmountPln: Math.min(
          100000,
          Math.max(0, Number(meta.agreedAmountPln ?? existingData.agreedAmountPln ?? job.baseAmountPln))
        ),
        timingStatus: meta.timingStatus ?? existingData.timingStatus ?? 'NEGOTIATING',
        agreedTimingLabel: (
          meta.agreedTimingLabel ??
          existingData.agreedTimingLabel ??
          ''
        ).slice(0, 80),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendChatMessageInFirestore(
  job: JobItem,
  msg: ChatMessage,
  senderUid: string
): Promise<void> {
  const safeJobId = job.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeMsgId = msg.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `jobChats/${safeJobId}/messages/${safeMsgId}`;
  try {
    await ensureJobChatMetaInFirestore(job, senderUid);
    await setDoc(doc(db, 'jobChats', safeJobId, 'messages', safeMsgId), {
      id: safeMsgId,
      jobId: safeJobId,
      senderUid: senderUid.slice(0, 128),
      senderName: (msg.senderName || 'Użytkownik MTC').slice(0, 80),
      senderRole: msg.sender === 'SYSTEM' ? 'SYSTEM' : 'USER',
      text: (msg.text || '').slice(0, 1000),
      imageUrl: (msg.imageUrl || '').slice(0, 350000),
      imageCaption: (msg.imageCaption || '').slice(0, 120),
      proposalAmountPln: msg.proposal
        ? Math.min(100000, Math.max(0, Number(msg.proposal.amountPln) || 0))
        : 0,
      proposalNote: (msg.proposal?.note || '').slice(0, 200),
      proposalStatus: msg.proposal ? msg.proposal.status : 'NONE',
      timingLabel: (msg.timingProposal?.timingLabel || '').slice(0, 80),
      timingNote: (msg.timingProposal?.note || '').slice(0, 200),
      timingStatus: msg.timingProposal ? msg.timingProposal.status : 'NONE',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateChatProposalStatusInFirestore(
  jobId: string,
  messageId: string,
  fields: { proposalStatus?: ProposalStatus; timingStatus?: ProposalStatus }
): Promise<void> {
  const safeJobId = jobId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeMsgId = messageId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `jobChats/${safeJobId}/messages/${safeMsgId}`;
  try {
    await updateDoc(doc(db, 'jobChats', safeJobId, 'messages', safeMsgId), fields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToJobChatInFirestore(
  jobId: string,
  currentUid: string,
  onUpdate: (partial: Partial<ChatThread>) => void
): () => void {
  const safeJobId = jobId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const metaRef = doc(db, 'jobChats', safeJobId);
  const messagesQuery = query(
    collection(db, 'jobChats', safeJobId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );

  const unsubMeta = onSnapshot(
    metaRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onUpdate({
        jobId,
        negotiationStatus: data.negotiationStatus === 'FINALIZED' ? 'FINALIZED' : 'NEGOTIATING',
        agreedAmountPln:
          typeof data.agreedAmountPln === 'number' && data.agreedAmountPln > 0
            ? data.agreedAmountPln
            : undefined,
        timingStatus: data.timingStatus === 'FINALIZED' ? 'FINALIZED' : 'NEGOTIATING',
        agreedTimingLabel: data.agreedTimingLabel ? String(data.agreedTimingLabel) : undefined,
      });
    },
    () => {
      // Non-fatal if doc does not exist yet
    }
  );

  const unsubMessages = onSnapshot(
    messagesQuery,
    (snap) => {
      if (snap.empty) return;
      const msgs: ChatMessage[] = snap.docs.map((d) => {
        const data = d.data();
        const isSys = data.senderRole === 'SYSTEM';
        const senderUid = String(data.senderUid || '');
        const hasProposal = data.proposalStatus && data.proposalStatus !== 'NONE';
        const hasTiming = data.timingStatus && data.timingStatus !== 'NONE';
        return {
          id: String(data.id || d.id),
          sender: isSys ? 'SYSTEM' : senderUid === currentUid ? 'ME' : 'PARTNER',
          senderName: String(data.senderName || 'Użytkownik MTC'),
          senderUid,
          text: data.text ? String(data.text) : undefined,
          imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
          imageCaption: data.imageCaption ? String(data.imageCaption) : undefined,
          proposal: hasProposal
            ? {
                amountPln: Number(data.proposalAmountPln || 0),
                note: data.proposalNote ? String(data.proposalNote) : undefined,
                status: data.proposalStatus as ProposalStatus,
              }
            : undefined,
          timingProposal: hasTiming
            ? {
                timingLabel: String(data.timingLabel || ''),
                note: data.timingNote ? String(data.timingNote) : undefined,
                status: data.timingStatus as ProposalStatus,
              }
            : undefined,
          timestamp: 'Na żywo',
        };
      });
      onUpdate({ jobId, messages: msgs });
    },
    () => {
      // Non-fatal permission/empty state before initial create
    }
  );

  return () => {
    unsubMeta();
    unsubMessages();
  };
}


