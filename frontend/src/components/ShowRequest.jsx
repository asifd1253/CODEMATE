import { useState } from "react";
import { useDispatch } from "react-redux";
import { Check, X } from "lucide-react";
import axios from "axios";
import { BASE_URL } from "../utils/constants";
import { removeRequest } from "../app/requestedSlice";
import MemberProfile from "./MemberProfile";

export default function ShowRequest({ request, onReview }) {
  const dispatch = useDispatch();
  const [pending, setPending] = useState("");
  const [failed, setFailed] = useState(false);
  const user = request.fromUserId;

  async function review(status) {
    setPending(status);
    setFailed(false);
    try {
      await axios.post(
        `${BASE_URL}/request/review/${status}/${request._id}`,
        {},
        { withCredentials: true },
      );
      dispatch(removeRequest(request._id));
      onReview({
        message:
          status === "accepted"
            ? `${user.firstName} is now in your network.`
            : `You declined the request from ${user.firstName}.`,
      });
    } catch {
      setFailed(true);
      setPending("");
    }
  }

  return (
    <article className="member-card request-card">
      <MemberProfile user={user} />
      <div className="request-controls">
        <div className="flex gap-2">
          <button
            className="network-action"
            disabled={!!pending}
            onClick={() => review("rejected")}
          >
            {pending === "rejected" ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <X size={16} />
            )}
            Decline
          </button>
          <button
            className="network-action network-primary"
            disabled={!!pending}
            onClick={() => review("accepted")}
          >
            {pending === "accepted" ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <Check size={16} />
            )}
            Accept
          </button>
        </div>
        {failed && (
          <p role="alert" className="mt-2 text-sm text-error">
            Couldn’t save. Please retry.
          </p>
        )}
      </div>
    </article>
  );
}
