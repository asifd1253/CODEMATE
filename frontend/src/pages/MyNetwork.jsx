import { useSelector } from "react-redux";
import { addConnections } from "../app/networkSlice";
import NetworkDirectory from "../components/NetworkDirectory";
import ShowNetwork from "../components/ShowNetwork";

export default function MyNetwork() {
  const connections = useSelector((state) => state.network.connections);
  return (
    <NetworkDirectory
      endpoint="/user/network"
      saveItems={addConnections}
      items={connections}
      renderItem={(connection) => (
        <ShowNetwork key={connection._id} connection={connection} />
      )}
    />
  );
}
