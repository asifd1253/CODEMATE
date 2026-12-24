import { createContext, useContext } from "react";
export const LiveContext = createContext(null);
export const useLiveChat = () => useContext(LiveContext);
