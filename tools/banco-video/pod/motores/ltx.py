#!/usr/bin/env python3
"""Trabajador de LTX-2.5 destilado (spec 018). Corre en el entorno de LTX-2 (``uv sync --extra natten``).

ESTADO: NO EJECUTADO. Escrito contra el código fijado (`Lightricks/LTX-2@v1.6.2`, f0f2f86), leído el
2026-11-27: lo comprueba el simulacro del tramo C antes del primer clip.

Repite ``ltx_pipelines.distilled.main()`` paso por paso, con el mismo analizador de argumentos y
las mismas llamadas, pero con el pipeline cargado una vez: ``DistilledPipeline(...)`` al cargar, y
por clip ``stream_chunks(...)`` y ``encode_media_segments(...)``. Los pesos son los cinco archivos
del README (unos 66 GiB), con sus banderas: ``--transformer-path``, ``--text-encoder-path``,
``--video-vae-path``, ``--audio-vae-path`` y ``--spatial-upsampler-path``. Sin
``--marker-root-path`` no se pone ninguna marca de agua.

**D-1**: el pipeline de dos etapas pide alto y ancho divisibles por 64. Se le pide primero lo que
pidió el banco (1280x720), con su propia comprobación (``assert_resolution``), que no gasta GPU; si
la rechaza, se usa el múltiplo de 64 más cercano (720 → 704), sin recortar ni escalar, y el rechazo
queda en los parámetros del clip para el informe («no igual resolución»).
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comun  # noqa: E402


def _base(a):
    return ["--transformer-path", a["transformador"], "--text-encoder-path", a["texto"], "--video-vae-path", a["vae_video"],
            "--audio-vae-path", a["vae_audio"], "--spatial-upsampler-path", a["escalador"]]


def _analizador(D):
    params = D.resolve_cli_params(distilled=True)  # lee el checkpoint de sys.argv, como el CLI
    return D.add_chunk_layout_args(D.add_keyframe_decode_arg(D.add_generated_keyframes_arg(
        D.default_2_stage_distilled_arg_parser(params=params, supports_auto_duration=True))))


def carga(a):
    import torch
    import ltx_pipelines.distilled as D

    sys.argv = ["ltx_pipelines.distilled", *_base(a)]
    analizador = _analizador(D)
    args = analizador.parse_args([*_base(a), "--prompt", "carga", "--output-path", os.devnull])
    pipe = D.DistilledPipeline(model_paths=args.model_paths, spatial_upsampler_path=args.spatial_upsampler_path,
                               loras=tuple(args.lora) if args.lora else (), quantization=args.quantization,
                               compilation_config=args.compile, offload_mode=args.offload_mode,
                               prompt_enhancer_gemma_root=args.prompt_enhancer_gemma_root,
                               diffvae_optimization=args.diffvae_optimization)
    return {"torch": torch, "D": D, "analizador": analizador, "pipe": pipe, "base": _base(a), "fps": a["fps"]}


def resolucion(D, alto, ancho):
    """D-1: lo pedido si el pipeline lo admite; si no, el múltiplo de 64 más cercano, y por qué."""
    try:
        D.assert_resolution(height=alto, width=ancho, is_two_stage=True)
        return alto, ancho, None
    except Exception as e:  # noqa: BLE001 — el motivo exacto va al registro
        cerca = lambda n: max(64, int(round(n / 64.0)) * 64)  # noqa: E731
        return cerca(alto), cerca(ancho), "%dx%d rechazado por el pipeline: %s" % (ancho, alto, e)


def genera(m, p):
    D, torch, par = m["D"], m["torch"], p["parametros"]
    alto, ancho, ajuste = resolucion(D, p["alto"], p["ancho"])
    fuerza = par.get("fuerza_imagen", 1.0)
    args = m["analizador"].parse_args([*m["base"], "--prompt", p["prompt"], "--seed", str(p["semilla"]), "--height", str(alto),
                                       "--width", str(ancho), "--num-frames", str(par["num_frames"]), "--frame-rate", str(m["fps"]),
                                       "--image", p["imagen"], "0", str(fuerza), "--output-path", p["salida"]])
    with torch.inference_mode():
        hdr = D.resolve_hdr_color_space(images=args.images, hdr=args.hdr)
        marca_video, marca_audio = D.markers_from_args(args, device=D.get_device(), color_space=hdr)
        trozos, _, _ = m["pipe"].stream_chunks(
            prompt=args.prompt, seed=args.seed, height=args.height, width=args.width, num_frames=args.num_frames,
            frame_rate=args.frame_rate, images=args.images, vae_dtype=D.vae_dtype_for_hdr(hdr, torch.bfloat16), color_space=hdr,
            enhance_prompt=args.enhance_prompt, enhance_static_cache=args.enhance_static_cache, tiling_config=D.AUTO_TILING,
            generated_keyframes=args.num_generated_keyframes, decode_with_keyframes=args.decode_with_keyframes,
            chunk_config=D.chunk_config_from_args(args))
        D.encode_media_segments(trozos, fps=args.frame_rate, output_path=args.output_path, video_chunks_number=None,
                                color_space=hdr, video_marker=marca_video, audio_marker=marca_audio)
    torch.cuda.empty_cache()
    salida = {"ancho": ancho, "alto": alto, "num_frames": args.num_frames, "fps": args.frame_rate, "fuerza_imagen": fuerza,
              "marca_de_agua": marca_video is not None or marca_audio is not None}
    if ajuste:
        salida["resolucion_ajustada"] = ajuste
    return salida


def comprueba():
    """Paso de la preparación, antes de bajar 66 GiB: el entorno importa el pipeline y ve la GPU."""
    import torch
    import ltx_pipelines.distilled  # noqa: F401

    if not torch.cuda.is_available():
        raise SystemExit("torch no ve la GPU (¿el driver no admite CUDA %s?)" % torch.version.cuda)
    print(json.dumps({"torch": torch.__version__, "cuda": torch.version.cuda, "gpu": torch.cuda.get_device_name(0)}))


if __name__ == "__main__":
    if sys.argv[1:2] == ["--comprueba"]:
        sys.exit(comprueba())
    sys.exit(comun.sirve(carga, genera))
