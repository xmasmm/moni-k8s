import type { HermesSnapshot, SnapshotWorkload } from "./context";

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function fmt(value: number) {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function dec(value: number) {
  return value.toString().replace(".", ",");
}

function memory(mi: number) {
  if (mi >= 1024) return `${(mi / 1024).toFixed(1).replace(".", ",")} GiB`;
  return `${fmt(mi)} MiB`;
}

function isProblem(workload: SnapshotWorkload) {
  return workload.status !== "Running" && workload.status !== "Completed";
}

function workloadLine(workload: SnapshotWorkload, includeCluster = false) {
  const location = includeCluster ? ` · ${workload.cluster}` : "";
  return `- **${workload.name}** (${workload.kind.toLowerCase()} en \`${workload.namespace}\`${location}) — \`${workload.status}\`, ${workload.ready} listos, ${workload.restarts} reinicios`;
}

function scopeName(snapshot: HermesSnapshot) {
  return snapshot.cluster ? snapshot.cluster.name : "la flota";
}

function healthAnswer(snapshot: HermesSnapshot) {
  const attention = snapshot.fleet.clusters.filter((c) => c.status !== "healthy");
  const critical = snapshot.fleet.clusters.filter((c) => c.status === "critical");
  const cluster = snapshot.cluster;

  if (cluster) {
    const problems = cluster.workloads.filter(isProblem);
    return [
      `### ${cluster.name}`,
      "",
      `El clúster está en estado **${cluster.status}** con un health score de **${dec(cluster.health)}%**. Utilización actual: **${dec(cluster.cpu)}% CPU** y **${dec(cluster.memory)}% memoria** en ${cluster.nodes} nodos.`,
      "",
      problems.length > 0
        ? `Hay **${problems.length} workloads degradados**:\n\n${problems.map((w) => workloadLine(w)).join("\n")}`
        : "No hay workloads degradados en este momento. Todos los pods monitorizados están en estado `Running` o `Completed`.",
      "",
      cluster.alerts.length > 0
        ? `Alertas activas: **${cluster.alerts.length}**. La más relevante es “${cluster.alerts[0].title}” (${cluster.alerts[0].age}).`
        : "No hay alertas activas en este clúster.",
      "",
      "**Siguiente paso recomendado:** revisa los eventos del namespace afectado y valida límites de recursos antes de hacer nuevos despliegues.",
    ].join("\n");
  }

  return [
    "### Estado de la flota",
    "",
    `Tienes **${snapshot.fleet.clusters.length} clústeres**, **${snapshot.fleet.nodes} nodos** y **${snapshot.fleet.pods} pods**. La utilización media es **${dec(snapshot.fleet.cpu)}% de CPU** y **${dec(snapshot.fleet.memory)}% de memoria**.`,
    "",
    `**${attention.length} entornos requieren atención**${critical.length ? `, ${critical.length} en estado crítico` : ""}:`,
    "",
    ...attention.map(
      (c) =>
        `- **${c.environment}** · \`${c.name}\` — salud ${dec(c.health)}%, CPU ${dec(c.cpu)}%, memoria ${dec(c.memory)}%${c.status === "critical" ? " ⚠️" : ""}`,
    ),
    "",
    `Hay **${snapshot.fleet.activeAlerts.length} alertas activas** y **${snapshot.fleet.problematicWorkloads.length} workloads degradados** en total.`,
    "",
    "**Prioridad sugerida:** empieza por el CrashLoopBackOff de staging y por la presión de memoria del clúster de desarrollo. Ambos pueden resolverse sin tocar producción.",
  ].join("\n");
}

function incidentAnswer(snapshot: HermesSnapshot) {
  const problems = (
    snapshot.cluster
      ? snapshot.cluster.workloads.filter(isProblem)
      : snapshot.fleet.problematicWorkloads
  ).sort((a, b) => b.restarts - a.restarts);

  if (problems.length === 0) {
    return [
      "### Sin fallos detectados",
      "",
      `No hay pods en CrashLoopBackOff, Pending ni ImagePullBackOff en ${scopeName(snapshot)}. Los workloads monitorizados están operativos.`,
      "",
      "Si ves un error que no aparece aquí, comparte el nombre del pod o el namespace y lo investigo.",
    ].join("\n");
  }

  const primary = problems[0];
  const commands =
    primary.status === "ImagePullBackOff"
      ? `kubectl -n ${primary.namespace} describe pod -l app=${primary.name}\nkubectl -n ${primary.namespace} get secret\nkubectl -n ${primary.namespace} get events --sort-by=.lastTimestamp | tail -20`
      : `kubectl -n ${primary.namespace} describe pod -l app=${primary.name}\nkubectl -n ${primary.namespace} logs -l app=${primary.name} --previous --tail=120\nkubectl -n ${primary.namespace} get events --sort-by=.lastTimestamp | tail -20`;

  const hypotheses: string[] = [];
  if (problems.some((w) => w.status === "CrashLoopBackOff")) {
    hypotheses.push(
      "- **CrashLoopBackOff:** el contenedor arranca y muere repetidamente. Suele venir de una variable de entorno o secreto ausente, una migración de base de datos fallida o un límite de memoria demasiado bajo.",
    );
  }
  if (problems.some((w) => w.status === "ImagePullBackOff")) {
    hypotheses.push(
      "- **ImagePullBackOff:** el nodo no puede descargar la imagen. Revisa que el `imagePullSecret` exista en el namespace y tenga permisos sobre el registro.",
    );
  }
  if (problems.some((w) => w.status === "Pending")) {
    hypotheses.push(
      "- **Pending:** el scheduler no encuentra capacidad. Puede ser falta de memoria/CPU solicitada o reglas de afinidad incompatibles.",
    );
  }

  return [
    `### Diagnóstico de ${scopeName(snapshot)}`,
    "",
    `He encontrado **${problems.length} workloads degradados**:`,
    "",
    ...problems
      .slice(0, 6)
      .map((w) => workloadLine(w, !snapshot.cluster)),
    "",
    "### Hipótesis principal",
    "",
    ...hypotheses,
    "",
    `Empieza por **${primary.name}** en el namespace \`${primary.namespace}\`: tiene ${primary.restarts} reinicios y estado \`${primary.status}\`.`,
    "",
    "```bash",
    commands,
    "```",
    "",
    "Si los logs apuntan a configuración, revisa también el ConfigMap y el Secret asociados antes de reiniciar el deployment.",
  ].join("\n");
}

function alertsAnswer(snapshot: HermesSnapshot) {
  const alerts = snapshot.cluster
    ? snapshot.cluster.alerts
    : snapshot.fleet.activeAlerts;
  const order = { critical: 0, warning: 1, info: 2 } as Record<string, number>;
  const sorted = [...alerts].sort(
    (a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3),
  );

  if (sorted.length === 0) {
    return [
      "### No hay alertas activas",
      "",
      `En ${scopeName(snapshot)} no queda ninguna alerta abierta o reconocida. Todo lo demás está en verde.`,
    ].join("\n");
  }

  return [
    "### Alertas activas",
    "",
    `Hay **${sorted.length} alertas** que requieren seguimiento en ${scopeName(snapshot)}:`,
    "",
    ...sorted.map(
      (alert) =>
        `- **${alert.severity === "critical" ? "Crítica" : alert.severity === "warning" ? "Aviso" : "Info"}** · ${alert.title} — \`${alert.cluster.split("-").slice(1, 2).join("")}\`, ${alert.resource} (${alert.age})`,
    ),
    "",
    "**Plan de acción:**",
    "1. Atiende primero la alerta crítica de presión de memoria: identifica los pods con mayor consumo y aplica límites o mueve cargas al pool user.",
    "2. Revisa el CrashLoopBackOff de staging: es el que más impacto tiene sobre la validación del próximo release.",
    "3. Las alertas de certificados y CPU pueden esperar a la ventana de mantenimiento.",
  ].join("\n");
}

function resourcesAnswer(snapshot: HermesSnapshot) {
  const namespaces = snapshot.cluster
    ? snapshot.cluster.topNamespaces
    : snapshot.fleet.topNamespaces;
  const pressured = snapshot.cluster
    ? snapshot.cluster.nodesDetail.filter(
        (node) => node.pressure || node.memory >= 88 || node.cpu >= 90,
      )
    : snapshot.fleet.pressuredNodes;

  return [
    "### Consumo de recursos",
    "",
    `El consumo global de ${scopeName(snapshot)} es **${dec(snapshot.cluster?.cpu ?? snapshot.fleet.cpu)}% de CPU** y **${dec(snapshot.cluster?.memory ?? snapshot.fleet.memory)}% de memoria**.`,
    "",
    "**Namespaces con mayor consumo** (suma de requests de los workloads):",
    "",
    ...namespaces.slice(0, 5).map(
      (ns) =>
        `- \`${ns.namespace}\` — ${fmt(ns.cpu)}m CPU · ${memory(ns.memory)}`,
    ),
    "",
    pressured.length > 0
      ? `**Nodos bajo presión:**\n\n${pressured
          .slice(0, 4)
          .map(
            (node) =>
              `- \`${node.name}\` — CPU ${dec(node.cpu)}%, memoria ${dec(node.memory)}%${node.pressure ? " (MemoryPressure)" : ""}`,
          )
          .join("\n")}`
      : "**Nodos:** no hay nodos por encima del 88% de memoria ni del 90% de CPU.",
    "",
    "**Recomendaciones:**",
    "- Mueve `notebook-runner` fuera del pool de desarrollo o limita su memoria a 2 GiB.",
    "- Configura un `HorizontalPodAutoscaler` para `checkout-api` y `worker-queue`.",
    "- Revisa requests vs. uso real con `kubectl top pods -A --sort-by=memory` antes de ajustar límites.",
    "",
    "```bash",
    "kubectl top nodes --sort-by=memory",
    "kubectl top pods -A --sort-by=memory | head -20",
    "kubectl get hpa -A",
    "```",
  ].join("\n");
}

function nodesAnswer(snapshot: HermesSnapshot) {
  const nodes = snapshot.cluster
    ? snapshot.cluster.nodesDetail
    : snapshot.fleet.pressuredNodes;

  if (nodes.length === 0) {
    return `No hay nodos bajo presión en ${scopeName(snapshot)}. Todos los nodos están en estado \`Ready\` y por debajo de los umbrales de CPU y memoria.`;
  }

  return [
    "### Nodos que requieren atención",
    "",
    ...nodes.slice(0, 6).map(
      (node) =>
        `- \`${node.name}\` · ${node.cluster} — CPU **${dec(node.cpu)}%**, memoria **${dec(node.memory)}%**, ${node.pods} pods${node.pressure ? " · **MemoryPressure**" : ""}`,
    ),
    "",
    "La presión de memoria hace que el kubelet pueda desalojar pods. Si se mantiene, mueve cargas no críticas a otro pool o amplía el pool temporalmente.",
    "",
    "```bash",
    "kubectl describe node <nombre-del-nodo> | sed -n '/Conditions/,/Addresses/p'",
    "kubectl get pods -A --field-selector spec.nodeName=<nombre-del-nodo>",
    "```",
  ].join("\n");
}

function costAnswer(snapshot: HermesSnapshot) {
  const clusters = snapshot.fleet.clusters;
  const total = snapshot.fleet.monthlyCost;
  const daily = clusters.reduce((sum, c) => sum + c.costPerDay, 0);

  return [
    "### Coste estimado de la flota",
    "",
    `El gasto actual es de **$${fmt(daily)}/día**, aproximadamente **$${fmt(total)}/mes** si el patrón se mantiene.`,
    "",
    "**Desglose por entorno:**",
    "",
    ...clusters.map(
      (c) =>
        `- **${c.environment}** · \`${c.name}\` — $${fmt(c.costPerDay)}/día (${((c.costPerDay / daily) * 100).toFixed(1).replace(".", ",")}% del total)`,
    ),
    "",
    "**Oportunidades de ahorro:**",
    "- El clúster de desarrollo está al 79% de CPU con un notebook consumiendo 620m: limita ese workload o prográmalo fuera del horario laboral.",
    "- Los nodos spot del pool user de staging pueden cubrir el 70% de la carga no crítica.",
    "- Programa el apagado del sandbox fuera del horario de oficina para reducir ~40% su coste.",
  ].join("\n");
}

function runbookAnswer(snapshot: HermesSnapshot) {
  const problems = snapshot.cluster
    ? snapshot.cluster.workloads.filter(isProblem)
    : snapshot.fleet.problematicWorkloads;
  const target = problems[0];

  return [
    "### Runbook: estabilizar un workload en CrashLoop",
    "",
    target
      ? `Aplicado a **${target.name}** en \`${target.namespace}\` (${target.status}, ${target.restarts} reinicios).`
      : "No hay un workload concreto en tu contexto; usa estos pasos como guía general.",
    "",
    "1. **Confirma el estado y los últimos eventos**",
    "```bash",
    target
      ? `kubectl -n ${target.namespace} rollout status deployment/${target.name}\nkubectl -n ${target.namespace} get pods -l app=${target.name}`
      : "kubectl get pods -A --field-selector=status.phase!=Running",
    "```",
    "",
    "2. **Lee los logs del contenedor anterior**",
    "```bash",
    target
      ? `kubectl -n ${target.namespace} logs -l app=${target.name} --previous --tail=150`
      : "kubectl -n <namespace> logs <pod> --previous --tail=150",
    "```",
    "",
    "3. **Valida configuración y secretos** — el 60% de los CrashLoop en staging vienen de una variable ausente o un secreto desincronizado.",
    "4. **Si el problema es de recursos**, sube el límite de memoria y vuelve a desplegar. Verifica primero el OOMKilled en `describe pod`.",
    "5. **Si el release es el culpable**, haz rollback y abre un incidente con el digest de la imagen:",
    "```bash",
    target
      ? `kubectl -n ${target.namespace} rollout undo deployment/${target.name}`
      : "kubectl -n <namespace> rollout undo deployment/<name>",
    "```",
    "",
    "Evita reiniciar pods en bucle: cada reinicio añade ruido y puede agotar el backoff del scheduler.",
  ].join("\n");
}

function securityAnswer(snapshot: HermesSnapshot) {
  const certAlert = snapshot.fleet.activeAlerts.find((alert) =>
    normalize(alert.title).includes("certificado"),
  );
  const imageAlert = snapshot.fleet.activeAlerts.find((alert) =>
    normalize(alert.title).includes("imagepull"),
  );

  return [
    "### Postura de seguridad",
    "",
    certAlert
      ? `- **Certificados:** hay una alerta activa, “${certAlert.title}” (${certAlert.cluster}). Revisa el \`Issuer\` y los logs de cert-manager; si la validación DNS-01 falla, el certificado no se renovará solo.`
      : "- **Certificados:** no hay certificados próximos a expirar en la flota.",
    imageAlert
      ? `- **Registro de imágenes:** “${imageAlert.title}” indica un problema de pull secret. Rota las credenciales de ghcr.io y limita el secreto al namespace \`ml\`.`
      : "- **Registro de imágenes:** todos los pull secrets están resolviendo correctamente.",
    "- **RBAC:** evita `cluster-admin` en workloads; usa `Role` + `RoleBinding` por namespace y service accounts dedicadas.",
    "- **Secretos:** considera External Secrets Operator o Azure Key Vault CSI en lugar de secretos estáticos en Git.",
    "",
    "```bash",
    "kubectl get certificates -A",
    "kubectl auth can-i --list --as=system:serviceaccount:ml:default",
    "kubectl get sa -A",
    "```",
  ].join("\n");
}

function greetingAnswer(snapshot: HermesSnapshot) {
  return [
    "Hola 👋 Soy **Hermes**, tu copiloto SRE.",
    "",
    `He revisado ${scopeName(snapshot)}: **${snapshot.fleet.clusters.length} clústeres**, **${snapshot.fleet.pods} pods** y **${snapshot.fleet.activeAlerts.length} alertas activas**.`,
    "",
    "Puedo ayudarte a diagnosticar workloads, revisar capacidad, preparar runbooks o estimar costes. ¿Por qué quieres empezar?",
  ].join("\n");
}

export function generateMockAnswer(
  question: string,
  snapshot: HermesSnapshot,
): string {
  const text = normalize(question);

  if (includesAny(text, ["hola", "buenas", "hey", "que tal"])) {
    return greetingAnswer(snapshot);
  }

  if (includesAny(text, ["gracias", "perfecto", "genial", "vale"])) {
    return "A mandar. Si quieres, puedo convertir el diagnóstico en un runbook paso a paso o revisar otro clúster de la flota.";
  }

  if (
    includesAny(text, [
      "crashloop",
      "crash loop",
      "fallo",
      "fallando",
      "falla",
      "error",
      "roto",
      "degradado",
      "no funciona",
      "reinicia",
      "oom",
      "pending",
      "imagepull",
      "pod",
    ])
  ) {
    return incidentAnswer(snapshot);
  }

  if (
    includesAny(text, ["coste", "costo", "gasto", "factura", "precio", "ahorrar", "dinero"])
  ) {
    return costAnswer(snapshot);
  }

  if (
    includesAny(text, [
      "memoria",
      "cpu",
      "consumo",
      "capacidad",
      "recurso",
      "namespace",
      "namespaces",
      "cuello",
    ])
  ) {
    return resourcesAnswer(snapshot);
  }

  if (includesAny(text, ["nodo", "nodos", "node", "notready", "presion", "pressure"])) {
    return nodesAnswer(snapshot);
  }

  if (
    includesAny(text, [
      "despliegue",
      "deploy",
      "rollback",
      "escalar",
      "scale",
      "runbook",
      "reiniciar",
      "release",
    ])
  ) {
    return runbookAnswer(snapshot);
  }

  if (
    includesAny(text, [
      "seguridad",
      "secreto",
      "secret",
      "certificado",
      "cert",
      "rbac",
      "permiso",
      "cve",
    ])
  ) {
    return securityAnswer(snapshot);
  }

  if (
    includesAny(text, [
      "alerta",
      "alertas",
      "incidente",
      "urgente",
      "que reviso",
      "prioridad",
    ])
  ) {
    return alertsAnswer(snapshot);
  }

  if (
    includesAny(text, [
      "salud",
      "estado",
      "resumen",
      "como esta",
      "overview",
      "situacion",
      "flota",
      "cluster",
      "clúster",
    ])
  ) {
    return healthAnswer(snapshot);
  }

  return [
    healthAnswer(snapshot),
    "",
    "---",
    "",
    "También puedo ayudarte con **diagnóstico de workloads**, **capacidad y costes**, **seguridad y certificados** o **runbooks de despliegue**. Dime qué te interesa y entro en detalle.",
  ].join("\n");
}
