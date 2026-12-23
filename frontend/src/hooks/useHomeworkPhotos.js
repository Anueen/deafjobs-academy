import {
  useEffect,
  useRef,
  useState,
} from "react";

import { compressImage } from "../utils/compressImage";

import {
  HOMEWORK_LIMITS,
} from "../constants/homework";

export default function useHomeworkPhotos() {
  const [photos, setPhotos] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const photosRef = useRef([]);
  const processingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      photosRef.current.forEach((photo) => {
        URL.revokeObjectURL(photo.preview);
      });

      photosRef.current = [];
    };
  }, []);

  const addPhotos = async (files) => {
    if (processingRef.current) return;

    const selected = Array.from(files || []);

    if (!selected.length) return;

    setError("");

    const available =
      HOMEWORK_LIMITS.MAX_PHOTOS -
      photosRef.current.length;

    if (selected.length > available) {
      setError(
        `You can add only ${available} more photo(s).`
      );

      return;
    }

    processingRef.current = true;
    setProcessing(true);

    const errors = [];

    try {
      for (const file of selected) {
        try {
          const compressed =
            await compressImage(file);

          if (!mountedRef.current) return;

          const photo = {
            id: crypto.randomUUID(),
            file: compressed,
            preview: URL.createObjectURL(compressed),
            size: compressed.size,
          };

          photosRef.current = [
            ...photosRef.current,
            photo,
          ];

          setPhotos([...photosRef.current]);
        } catch (error) {
          errors.push(
            error.message || "Unable to process photo."
          );
        }
      }

      if (mountedRef.current) {
        setError(errors.join(" "));
      }
    } finally {
      processingRef.current = false;

      if (mountedRef.current) {
        setProcessing(false);
      }
    }
  };

  const removePhoto = (id) => {
    if (processingRef.current) return;

    const photo = photosRef.current.find(
      (item) => item.id === id
    );

    if (photo) {
      URL.revokeObjectURL(photo.preview);
    }

    photosRef.current = photosRef.current.filter(
      (item) => item.id !== id
    );

    setPhotos([...photosRef.current]);
    setError("");
  };

  const clearPhotos = () => {
    if (processingRef.current) return;

    photosRef.current.forEach((photo) => {
      URL.revokeObjectURL(photo.preview);
    });

    photosRef.current = [];
    setPhotos([]);
    setError("");
  };

  return {
    photos,
    processing,
    error,
    addPhotos,
    removePhoto,
    clearPhotos,
  };
}
