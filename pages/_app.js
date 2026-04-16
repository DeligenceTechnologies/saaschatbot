import "@/styles/globals.css";
import { AppStoreProvider } from "../lib/store/appStore.js";

export default function App({ Component, pageProps }) {
  return (
    <AppStoreProvider>
      <Component {...pageProps} />
    </AppStoreProvider>
  );
}


