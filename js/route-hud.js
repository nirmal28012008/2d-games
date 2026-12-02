function requiredElement(root, selector) {
  const element = root.querySelector(selector);
  if (!element) {
    throw new Error(`Route-status HUD is missing "${selector}".`);
  }
  return element;
}

export function createRouteHud(root) {
  if (!root) {
    throw new Error('Required tube-route HUD "#route-hud" was not found.');
  }

  const hud = {
    root,
    total: requiredElement(root, "[data-route-total]"),
    open: requiredElement(root, "[data-route-open]"),
    obstructed: requiredElement(root, "[data-route-obstructed]"),
    stalled: requiredElement(root, "[data-route-stalled]"),
    status: requiredElement(root, "[data-route-status]"),
    previousValues: "",
  };
  updateRouteHud(hud, {
    totalSegments: 0,
    openSegments: 0,
    obstructedSegments: 0,
    stalledIonCount: 0,
    status: "CLEAR",
  });
  return hud;
}

export function updateRouteHud(hud, routeStatus) {
  const values = [
    routeStatus.totalSegments,
    routeStatus.openSegments,
    routeStatus.obstructedSegments,
    routeStatus.stalledIonCount,
    routeStatus.status,
  ].join(":");
  if (hud.previousValues === values) {
    return;
  }

  hud.total.textContent = String(routeStatus.totalSegments);
  hud.open.textContent = String(routeStatus.openSegments);
  hud.obstructed.textContent = String(routeStatus.obstructedSegments);
  hud.stalled.textContent = String(routeStatus.stalledIonCount);
  hud.status.textContent = routeStatus.status;
  hud.root.dataset.routeState = routeStatus.status
    .toLowerCase()
    .replaceAll(" ", "-");
  hud.status.setAttribute(
    "aria-label",
    `Tube route ${routeStatus.status.toLowerCase()}`,
  );
  hud.previousValues = values;
}
