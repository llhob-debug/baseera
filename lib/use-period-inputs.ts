"use client";

import { useSyncExternalStore } from "react";

const eventName = "baseera:current-period";
const fields = { revenue: "", costs: "" };
type Field = keyof typeof fields;

function subscribe(onChange: () => void) {
  window.addEventListener(eventName, onChange);
  return () => window.removeEventListener(eventName, onChange);
}

function read(field: Field) {
  try { return sessionStorage.getItem(eventName + ":" + field) ?? fields[field]; }
  catch { return fields[field]; }
}

function write(field: Field, value: string) {
  fields[field] = value;
  try {
    if (value === "") sessionStorage.removeItem(eventName + ":" + field);
    else sessionStorage.setItem(eventName + ":" + field, value);
  } catch { /* This tab can still pass the values between reports in memory. */ }
  window.dispatchEvent(new Event(eventName));
}

const empty = () => "";
const getRevenue = () => read("revenue");
const getCosts = () => read("costs");
const setRevenue = (value: string) => write("revenue", value);
const setCosts = (value: string) => write("costs", value);

export function usePeriodInputs() {
  const revenue = useSyncExternalStore(subscribe, getRevenue, empty);
  const costs = useSyncExternalStore(subscribe, getCosts, empty);
  return { revenue, costs, setRevenue, setCosts };
}
