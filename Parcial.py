import math
import random
from typing import List, Optional

def sim_cafeteria(
    n: int = 6,
    mean_interarrival: float = 4.0,   # media de la exponencial
    a: float = 2.0, b: float = 5.0,   # intervalo de la uniforme
    u_arrivals: Optional[List[float]] = None,   # U para interarribos (opcional)
    u_services: Optional[List[float]] = None,   # U para servicios (opcional)
    seed: Optional[int] = None
):
    """
    Simula un sistema de un solo servidor con:
    - Interarribos ~ Exponencial(media = mean_interarrival), T = -λ ln(U), λ = mean_interarrival
    - Servicio ~ Uniforme[a, b], S = a + (b-a)U
    """

    if seed is not None:
        random.seed(seed)

    # Generar U si no se pasan listas
    if u_arrivals is None:
        u_arrivals = [random.random() for _ in range(n)]
    if u_services is None:
        u_services = [random.random() for _ in range(n)]

    # 1) Interarribos (T) y llegadas acumuladas
    lam = mean_interarrival  # usamos la forma T = -λ ln(U) como en tu cuaderno
    inter = [-lam * math.log(u) for u in u_arrivals]
    llegada = []
    acc = 0.0
    for t in inter:
        acc += t
        llegada.append(round(acc, 2))

    # 2) Servicios
    servicio = [round(a + (b - a) * u, 2) for u in u_services]

    # 3) Lógica de cola (FIFO, un servidor)
    inicio = []
    fin = []
    espera = []
    tiempo_sistema = []

    fin_prev = 0.0
    for i in range(n):
        ini = max(llegada[i], fin_prev)
        end = ini + servicio[i]
        wait = ini - llegada[i]
        tis = wait + servicio[i]

        inicio.append(round(ini, 2))
        fin.append(round(end, 2))
        espera.append(round(wait, 2))
        tiempo_sistema.append(round(tis, 2))
        fin_prev = end

    # 4) Promedio de espera
    prom_espera = round(sum(espera) / n, 3)

    # 5) Mostrar tabla
    headers = ["Cliente", "Llegada", "Servicio", "Inicio", "Fin", "Espera", "Tiempo en sistema"]
    print("{:>7s} {:>8s} {:>8s} {:>8s} {:>8s} {:>8s} {:>18s}".format(*headers))
    for i in range(n):
        print("{:>7d} {:>8.2f} {:>8.2f} {:>8.2f} {:>8.2f} {:>8.2f} {:>18.2f}".format(
            i+1, llegada[i], servicio[i], inicio[i], fin[i], espera[i], tiempo_sistema[i]
        ))
    print("\nPromedio de espera en la fila:", prom_espera, "min")

    return {
        "llegada": llegada,
        "servicio": servicio,
        "inicio": inicio,
        "fin": fin,
        "espera": espera,
        "tiempo_sistema": tiempo_sistema,
        "prom_espera": prom_espera
    }


# ============================
# EJEMPLO 1: Reproducir tu cuaderno
# (U de interarribos: 0.1, 0.2, 0.3, 0.4, 0.5, y agrego uno más para completar 6)
print("\n=== EJEMPLO 1: Reproduciendo tus valores U ===")
u_a = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]   # agrega o cambia si quieres
u_s = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]
sim_cafeteria(n=6, mean_interarrival=4, a=2, b=5, u_arrivals=u_a, u_services=u_s)

# ============================
# EJEMPLO 2: Generar aleatorios con semilla (para replicar)
# print("\n=== EJEMPLO 2: Aleatorios con semilla ===")
# sim_cafeteria(n=6, mean_interarrival=4, a=2, b=5, seed=123)
