# Método de la regla «actualizar o esperar»

Escrito y guardado en git **antes** de calcular ningún resultado de la regla.

**Pregunta.** ¿Hay una forma de esperar que reduzca la exposición a regresiones frente a «actualiza siempre»?

**Simulación.** Una persona decide una vez al día, a las 12:00 UTC. Solo conoce lo publicado hasta ese momento: una regresión se conoce cuando sale la versión que la arregla. Nunca baja de versión.

**Reglas candidatas**, con N = 0, 1, 2, 3, 5, 7, 10 y 14 días:

- `madura-N`: de las versiones con al menos N días, elige la que tiene menos regresiones conocidas; en empate, la más nueva. `madura-0` equivale a «actualiza siempre».
- `reactiva-N`: no se mueve mientras su versión no tenga regresiones conocidas; cuando las tiene, aplica `madura-N`.

**Medida.** Exposición: por cada día, cuántas regresiones declaradas con origen conocido afectan a la versión instalada, se supiera ya o no. Se publica la media por día. Al lado va el costo: días de retraso respecto a la última versión y arreglos («Fixed…») pendientes de recibir.

**Datos separados.**

- Para elegir la regla: del 1 de febrero al 31 de octubre de 2026, usando solo regresiones arregladas hasta el 31 de octubre.
- Para comprobarla: del 1 de noviembre al 24 de diciembre de 2026. No se usa para elegir.

**Elección.** La candidata con menor exposición en el primer periodo, entre las de retraso medio de 14 días o menos. En empate, la de menor retraso.

**Se dirá que mejora** solo si en el segundo periodo reduce la exposición al menos un 20 % y el intervalo del 95 % de la diferencia no incluye el cero. El intervalo sale de repetir el cálculo 10 000 veces remuestreando las versiones de origen. Si no, se publica que no mejora.

**Sesgo conocido.** Las regresiones de las versiones más nuevas pueden no estar declaradas aún. Eso favorece a «actualiza siempre» al final del segundo periodo. Se publica también el resultado hasta el 24 de noviembre como contraste.
