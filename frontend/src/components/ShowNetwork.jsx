import { MessageCircle, UserRoundCheck } from "lucide-react";
import { Link } from "react-router";
import MemberProfile from "./MemberProfile";

export default function ShowNetwork({ connection }) {
  return (
    <article className="member-card flex flex-col gap-5">
      <MemberProfile user={connection}>
        <span className="member-status">
          <UserRoundCheck size={16} aria-hidden="true" />
          Connected
        </span>
      </MemberProfile>
      <Link className="network-action mt-auto" to={`/chat/${connection._id}`}>
        <MessageCircle size={17} /> Message
      </Link>
    </article>
  );
}
