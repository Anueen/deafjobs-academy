import { createContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      setUser(null);
      setProfile(null);

      try {
        if (currentUser) {
          const snapshot = await getDoc(doc(db, "users", currentUser.uid));

          if (snapshot.exists() && snapshot.data().active === true) {
            setProfile(snapshot.data());
            setUser(currentUser);
          } else {
            await signOut(auth);
          }
        }
      } catch (error) {
        console.error("Authentication error:", error);
        await signOut(auth);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: profile?.role ?? null,
        loading,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
