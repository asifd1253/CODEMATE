import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { addNewRequests } from "../app/requestedSlice";
import NetworkDirectory from "../components/NetworkDirectory";
import ShowRequest from "../components/ShowRequest";

export default function MyRequests() {
  const requests = useSelector((state) => state.requested.new_requests);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <NetworkDirectory
      requests
      endpoint="/user/requests/received"
      saveItems={addNewRequests}
      items={requests}
      notice={notice?.message}
      renderItem={(request) => (
        <ShowRequest key={request._id} request={request} onReview={setNotice} />
      )}
    />
  );
}
