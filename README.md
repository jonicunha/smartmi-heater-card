# 🔥 Smartmi Heater Card

Um card personalizado e minimalista para o **Home Assistant** (Lovelace), desenhado para o aquecedor convector **Smartmi Smart Convector Heater 1S (`zhimi.heater.zb1`)** via integração **Xiaomi Miot Auto**.

Combina uma ilustração vetorial em perspetiva 3/4 fiel ao equipamento real com **visor OLED lateral vivo**, **ondas de calor animadas**, **slider direto de temperatura** e controlos rápidos de bloqueio, ecrã e som.

---

## ✨ Funcionalidades

* **Ilustração Vetorial em Perspetiva 3/4 (Smartmi 1S):**
  * **Visor Lateral OLED Vivo:** Mostra a temperatura alvo (`22°`) e a humidade ambiente (`61%`), escurecendo automaticamente quando desligas a luz do visor físico.
  * **Ondas de Calor & Grelha Luminosa:** Grelha superior com brilho laranja pulsante e ondas de convecção a subir enquanto aquece, ou brilho dourado suave quando atinge a temperatura alvo.
  * **Toque Direto no Desenho:** Liga ou desliga o aquecedor com um toque.
* **Controlo Tátil Rápido:**
  * **Slider de Temperatura (`16 °C` – `28 °C`):** Ajuste imediato num deslize, com feedback visual em tempo real.
  * **Gaveta de Temporizador (`0h` – `8h`):** Toca na coluna *Temporizador* para definir rapidamente o desligamento automático (`Desligar`, `1h`, `2h`, `4h`, `6h`, `8h`).
* **Atalhos Discretos no Cabeçalho:**
  * **Bloqueio de Segurança (`physical_controls_locked`):** Ativa/desativa o bloqueio de crianças.
  * **Luz do Visor (`indicator_light`):** Toque simples liga/desliga o ecrã; **toque longo (0.5s)** abre o controlo de brilho.
  * **Alerta Sonoro (`alarm`):** Ativa/desativa o *bip* do equipamento.

---

## 📦 Instalação

### Via HACS (Recomendado)
1. Abre o **HACS** no teu Home Assistant.
2. Clica nos **3 pontos** no canto superior direito e seleciona **Repositórios personalizados**.
3. Adiciona o URL deste repositório (`https://github.com/jonicunha/smartmi-heater-card`) e escolhe a categoria **Dashboard**.
4. Procura por **Smartmi Heater Card** e clica em **Transferir**.
5. Recarrega a página do teu dashboard (`Ctrl + F5` ou *Reload* no Fully Kiosk Browser).

### Instalação Manual
1. Faz o download do ficheiro `smartmi-heater-card.js`.
2. Copia-o para a pasta `/config/www/` do teu Home Assistant.
3. Vai a **Definições** ➔ **Painéis** ➔ **3 pontos** ➔ **Recursos** e adiciona `/local/smartmi-heater-card.js` como **Módulo JavaScript**.

---

## ⚙️ Configuração

Adiciona um card manual no teu dashboard com a seguinte configuração YAML:

```yaml
type: custom:smartmi-heater-card
name: Aquecedor
entity: climate.zhimi_zb1_b1cb_heater
temperature_entity: sensor.zhimi_zb1_b1cb_temperature
humidity_entity: sensor.zhimi_zb1_b1cb_relative_humidity
countdown_entity: number.zhimi_zb1_b1cb_countdown_time
lock_entity: switch.zhimi_zb1_b1cb_physical_controls_locked
indicator_light_entity: light.zhimi_zb1_b1cb_indicator_light
alarm_entity: switch.zhimi_zb1_b1cb_alarm
```

### Opções Disponíveis

| Opção | Tipo | Obrigatório | Descrição |
| :--- | :--- | :---: | :--- |
| `entity` | `string` | **Sim** | Entidade `climate` principal do aquecedor Smartmi. |
| `name` | `string` | Não | Título exibido no topo esquerdo do card (por defeito: `Aquecedor`). |
| `temperature_entity` | `string` | Não | Sensor externo ou dedicado de temperatura ambiente (`sensor.*_temperature`). |
| `humidity_entity` | `string` | Não | Sensor de humidade relativa (`sensor.*_relative_humidity`). |
| `countdown_entity` | `string` | Não | Entidade `number` do temporizador em horas (`0` a `8`). |
| `lock_entity` | `string` | Não | Switch de bloqueio físico de segurança (`physical_controls_locked`). |
| `indicator_light_entity` | `string` | Não | Entidade `light` do visor OLED do aquecedor. |
| `alarm_entity` | `string` | Não | Switch do som/bip de confirmação (`alarm`). |
| `min_temp` | `number` | Não | Temperatura mínima do slider (por defeito: `16`). |
| `max_temp` | `number` | Não | Temperatura máxima do slider (por defeito: `28`). |

---

## 📸 Pré-visualização

![Smartmi Heater Card](screenshot.png)
