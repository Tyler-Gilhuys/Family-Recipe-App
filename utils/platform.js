import { Platform } from "react-native";

// True only for an actual desktop/laptop browser. Platform.OS === "web" is
// also true on a phone's browser, which is why that alone isn't enough here —
// window.open()+print() behaves badly on mobile Safari/Chrome.
export function canSavePdf() {
    if (Platform.OS !== "web") return false;
    if (typeof navigator === "undefined") return false;

    return !/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}