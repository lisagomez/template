#!/usr/bin/env python3
"""Trabajador de Wan 2.2 I2V-A14B (spec 018). Corre en el entorno de Wan, dentro del pod.

ESTADO: NO EJECUTADO. Escrito contra el código fijado (`Wan-Video/Wan2.2@1ea34ff`), leído el
2026-11-27: lo comprueba el simulacro del tramo C antes del primer clip.

Hace lo mismo que ``generate.py --task i2v-A14B`` en una GPU (sus valores por omisión para un solo
proceso), con el modelo cargado una vez:

- ``wan.WanI2V(config=WAN_CONFIGS["i2v-A14B"], checkpoint_dir, device_id=0, rank=0, ...)`` con
  ``convert_model_dtype=True``, la receta del README para 80 GB;
- ``generate(prompt, img, max_area=MAX_AREA_CONFIGS[size], frame_num, shift, sample_solver,
  sampling_steps, guide_scale, seed, offload_model=True)``: ``offload_model`` es lo que
  ``generate.py`` pone solo con un único proceso;
- ``save_video(tensor=video[None], save_file, fps=cfg.sample_fps, nrow=1, normalize=True,
  value_range=(-1, 1))``.

**Por qué no ``import wan``**: en ese commit, ``wan/__init__.py`` importa también los módulos de
animación y de voz, que piden ``decord`` (sin ruedas para Python 3.12), ``peft`` y ``librosa``. Así
que se registra el paquete ``wan`` sin ejecutar su ``__init__`` y se importan solo los módulos de
imagen a video. El código que genera es el mismo, sin una línea cambiada.
"""
import json
import os
import sys
import types

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun  # noqa: E402


def _paquete_wan(repo):
    paquete = types.ModuleType("wan")
    paquete.__path__ = [os.path.join(repo, "wan")]
    sys.modules["wan"] = paquete


def carga(a):
    _paquete_wan(a["repo"])
    import torch
    from wan.configs import MAX_AREA_CONFIGS, WAN_CONFIGS
    from wan.image2video import WanI2V
    from wan.utils.utils import save_video

    cfg = WAN_CONFIGS["i2v-A14B"]
    modelo = WanI2V(config=cfg, checkpoint_dir=a["pesos"], device_id=0, rank=0, t5_fsdp=False, dit_fsdp=False,
                    use_sp=False, t5_cpu=False, convert_model_dtype=True)
    return {"torch": torch, "cfg": cfg, "modelo": modelo, "areas": MAX_AREA_CONFIGS, "guarda": save_video}


def genera(m, p):
    from PIL import Image

    par = p["parametros"]
    tamano = "%d*%d" % (p["ancho"], p["alto"])
    if tamano not in m["areas"]:
        raise ValueError("Wan no admite %s (admite %s)" % (tamano, ", ".join(m["areas"])))
    img = Image.open(p["imagen"]).convert("RGB")
    solver = par.get("sample_solver", "unipc")
    with m["torch"].no_grad():
        video = m["modelo"].generate(p["prompt"], img, max_area=m["areas"][tamano], frame_num=par["frame_num"],
                                     shift=par["sample_shift"], sample_solver=solver, sampling_steps=par["sample_steps"],
                                     guide_scale=par["sample_guide_scale"], seed=p["semilla"], offload_model=True)
    m["guarda"](tensor=video[None], save_file=p["salida"], fps=m["cfg"].sample_fps, nrow=1, normalize=True, value_range=(-1, 1))
    _, cuadros, alto, ancho = video.shape
    m["torch"].cuda.empty_cache()
    return {"ancho": int(ancho), "alto": int(alto), "cuadros": int(cuadros), "fps": m["cfg"].sample_fps, "sample_solver": solver,
            "offload_model": True, "convert_model_dtype": True}


def comprueba(repo):
    """Paso de la preparación, antes de bajar 117 GiB: el entorno importa la ruta de imagen a video y ve la GPU."""
    _paquete_wan(repo)
    import flash_attn
    import torch
    from wan.image2video import WanI2V  # noqa: F401

    if not torch.cuda.is_available():
        raise SystemExit("torch no ve la GPU")
    print(json.dumps({"torch": torch.__version__, "cuda": torch.version.cuda, "flash_attn": flash_attn.__version__,
                      "gpu": torch.cuda.get_device_name(0)}))


if __name__ == "__main__":
    if sys.argv[1:2] == ["--comprueba"]:
        sys.exit(comprueba(sys.argv[2]))
    sys.exit(comun.sirve(carga, genera))
