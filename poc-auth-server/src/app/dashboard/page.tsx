"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

export default function Dashboard() {
  const { data: session, status } = useSession();
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      setUser({
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        role: session.user.role,
      });
    } else if (status !== "loading") {
      setError("Not authenticated");
      router.push("/login");
    }
  }, [status, session, router]);

  const handleStoriesPlusClick = () => {
    if (session?.userData?.vue) {
      const userData = session.userData.vue;
      console.log("Sending userData to Vue portal:", userData);
      const portalWindow = window.open("http://localhost:8080", "_blank");
      if (portalWindow) {
        setTimeout(() => {
          portalWindow.postMessage({ userData }, "http://localhost:8080");
          console.log("postMessage sent to http://localhost:8080");
        }, 1000);
      } else {
        setError("Failed to open Vue portal");
        console.error("Window open failed");
      }
    } else {
      setError("No Vue user data available");
      console.error("No Vue userData in session");
    }
  };

  const handleLfidClick = () => {
    if (session?.userData?.react) {
      const userData = session.userData.react;
      console.log("Sending userData to React portal:", userData);
      const portalWindow = window.open("http://localhost:3001", "_blank");
      if (portalWindow) {
        setTimeout(() => {
          portalWindow.postMessage({ userData }, "http://localhost:3001");
          console.log("postMessage sent to http://localhost:3001");
        }, 1000);
      } else {
        setError("Failed to open React portal");
        console.error("Window open failed");
      }
    } else {
      setError("No React user data available");
      console.error("No React userData in session");
    }
  };

  if (status === "loading") return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-500">{error}</div>;
  if (!user) return <div className="min-h-screen flex items-center justify-center">Loading user data...</div>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md text-gray-700">
        <h1 className="text-2xl font-bold mb-4">Welcome, {user.name}!</h1>
        <p className="mb-2">Email: {user.email}</p>
        <p className="mb-4">User ID: {user.id}</p>
        <button
          onClick={handleStoriesPlusClick}
          className="w-full bg-blue-500 text-white p-2 rounded hover:bg-blue-600"
        >
          Open Stories+
        </button>
        <button
          onClick={handleLfidClick}
          className="w-full mt-2 bg-green-500 text-white p-2 rounded hover:bg-green-600"
        >
          Open LFID
        </button>
      </div>
    </div>
  );
}