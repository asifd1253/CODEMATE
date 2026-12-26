import { useEffect } from "react";
import axios from "axios";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router";
import { addUser } from "../app/userSlice";
import { BASE_URL } from "../utils/constants";

const useLoggedIn = (destination = "/feed") => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    const checkLogin = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/profile/view`, {
          withCredentials: true,
          signal: controller.signal,
        });

        dispatch(addUser(res.data));
        navigate(destination, { replace: true });
      } catch {
        // The form remains available to signed-out visitors.
      }
    };

    checkLogin();
    return () => controller.abort();
  }, [dispatch, navigate, destination]);
};

export default useLoggedIn;
