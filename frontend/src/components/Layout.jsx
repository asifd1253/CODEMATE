import {
  Navigate,
  Outlet,
  useLocation,
  useMatch,
  useNavigate,
} from "react-router";
import Footer from "./Footer";
import Navbar from "./Navbar";
import LiveChat from "./LiveChat";
import { useEffect, useState } from "react";
import { BASE_URL } from "../utils/constants";
import { useDispatch, useSelector } from "react-redux";
import { addUser, removeUser } from "../app/userSlice";
import axios from "axios";

const Layout = () => {
  const { pathname } = useLocation();
  const inChat = useMatch("/chat/:peer?");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const userData = useSelector((store) => store.user);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (userData || loadFailed) return;
    const controller = new AbortController();
    axios
      .get(BASE_URL + "/profile/view", {
        withCredentials: true,
        signal: controller.signal,
      })
      .then(({ data }) => dispatch(addUser(data)))
      .catch((error) => {
        if (controller.signal.aborted) return;
        if ([400, 401].includes(error.response?.status)) {
          dispatch(removeUser());
          navigate(
            pathname === "/"
              ? "/about"
              : pathname.replace(/\/+$/, "") === "/premium"
                ? "/login?next=premium"
                : "/login",
            { replace: true },
          );
        } else {
          setLoadFailed(true);
        }
      });
    return () => controller.abort();
  }, [userData, loadFailed, dispatch, navigate, pathname]);

  if (!userData) {
    return (
      <div role="status" className="p-10 text-center">
        {loadFailed ? (
          <button
            className="btn"
            onClick={() => {
              setLoadFailed(false);
            }}
          >
            Retry loading profile
          </button>
        ) : (
          "Loading profile…"
        )}
      </div>
    );
  }

  const accountPages = [
    "/profile/edit",
    "/settings",
    "/premium",
    "/reset-password",
    "/delete-account",
  ];
  if (
    !userData.photoUrl &&
    !accountPages.includes(pathname.replace(/\/+$/, ""))
  ) {
    return <Navigate to="/profile/edit" replace />;
  }

  return (
    <LiveChat key={userData._id} enabled={!!userData.photoUrl}>
      <div
        className={
          inChat
            ? "flex h-dvh flex-col overflow-hidden"
            : "flex min-h-screen flex-col"
        }
      >
        <Navbar />
        <main className="min-h-0 flex-1">
          <Outlet />
        </main>
        {!inChat && <Footer />}
      </div>
    </LiveChat>
  );
};

export default Layout;
