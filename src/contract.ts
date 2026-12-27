import { defineContract, get } from "@usevibejs/contract";
import * as v from "valibot";

/** `GET /flags` returns the flags that `expose` allows. The route does not exist without it. */
export const flagsContract = defineContract("/flags", {
  list: get("/", { access: "public", response: v.record(v.string(), v.boolean()) }),
});
