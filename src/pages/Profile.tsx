import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getToken, getRole } from "../utils/token";
import { getUserProfile } from "../api/user";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

export function Profile() {
  const navigate = useNavigate();

  useEffect(() => {
    const redirectToCorrectProfile = async () => {
      if (!getToken()) {
        navigate("/login");
        return;
      }
      try {
        let userRole = getRole();
        if (!userRole) {
          const profile = await getUserProfile();
          userRole = profile.role || "CLIENTE";
        }
        if (userRole === "ADMINISTRADOR") {
          navigate("/admin-profile", { replace: true });
        } else {
          navigate("/user-profile", { replace: true });
        }
      } catch (error) {
        console.error("Error al obtener el perfil:", error);
        navigate("/login");
      }
    };

    void redirectToCorrectProfile();
  }, [navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-[#060b12]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-2 border-[#0a7cff] border-t-transparent" />
          <p className="text-sm text-[#a9b8ca]">Cargando perfil...</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
