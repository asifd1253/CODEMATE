import { UserRoundCheck } from "lucide-react";
import MemberProfile from "./MemberProfile";

export default function ShowNetwork({ connection }) {
  return (
    <article className="member-card">
      <MemberProfile user={connection}>
        <span className="member-status">
          <UserRoundCheck size={16} aria-hidden="true" />
          Connected
        </span>
      </MemberProfile>
    </article>
  );
}
