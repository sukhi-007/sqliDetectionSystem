# inference.py
import sys
import json
import os
import traceback

# Use joblib to load sklearn model
import joblib
import numpy as np

# Optional: try to import keras if you have a CNN extractor
try:
    from tensorflow.keras.models import load_model
    KERAS_AVAILABLE = True
except Exception:
    KERAS_AVAILABLE = False

# Path to RF model (the file you uploaded)
RF_MODEL_PATH = "./models/rf_model.pkl"   # <--- using your uploaded path exactly

# Optional CNN feature extractor path: from env var if provided
CNN_MODEL_PATH = "./models/cnn_extractor.h5"  # e.g., './cnn_feature_extractor.h5'

def load_rf(path):
    # joblib works for sklearn pickles, but environment must be compatible
    return joblib.load(path)

def extract_features_with_cnn(texts):
    """
    Example: if you have CNN that takes tokenized inputs, load it and predict features.
    As a placeholder, if no CNN model present, use a simple tf-idf-like vectorization.
    """
    if CNN_MODEL_PATH and KERAS_AVAILABLE and os.path.exists(CNN_MODEL_PATH):
        cnn = load_model(CNN_MODEL_PATH)
        # You must implement proper preprocessing to match your CNN (tokenization, padding).
        # Placeholder: assume cnn.predict accepts array-like and returns a feature vector
        # WARNING: adapt to your model specifics.
        features = cnn.predict(texts)
        return features
    else:
        # fallback simple extractor: character-level hash-based features (deterministic)
        features = []
        for t in texts:
            if t is None:
                t = ""
            s = str(t)
            # simple features: length, count spaces, sum of char codes mod 1000, normalized
            length = len(s)
            spaces = s.count(' ')
            char_sum = sum(ord(c) for c in s) % 1000
            features.append([length, spaces, char_sum])
        return np.array(features, dtype=float)

def main():
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw)
        input_obj = payload.get('input', {})
    except Exception as e:
        print(json.dumps({"error":"invalid input JSON","detail":str(e)}))
        sys.exit(1)

    # Example: suppose frontend sends { "text": "...", "other_field": 123 }
    # Decide which field(s) to convert into features. Here we'll look for "text" or flatten.
    texts = []
    if isinstance(input_obj, dict) and 'text' in input_obj:
        texts = [input_obj['text']]
    else:
        # flatten all string fields into one
        concat = []
        def collect_strings(x):
            if isinstance(x, dict):
                for v in x.values():
                    collect_strings(v)
            elif isinstance(x, list):
                for v in x:
                    collect_strings(v)
            elif isinstance(x, str):
                concat.append(x)
            else:
                concat.append(str(x))
        collect_strings(input_obj)
        texts = [' '.join(concat)]

    # Extract features
    features = extract_features_with_cnn(texts)  # shape: (n_samples, n_features)

    # Load RF model
    try:
        rf = load_rf(RF_MODEL_PATH)
    except Exception as e:
        # return helpful error so Node can show it
        tb = traceback.format_exc()
        print(json.dumps({"error":"failed to load rf model","detail": str(e), "trace": tb}))
        sys.exit(2)

    # Predict using RF. Adjust if your RF expects specific shaped input
    try:
        # If features are 1d, make 2d
        import numpy as _np
        X = _np.array(features)
        # If RF expects more features than provided, you must pre-process accordingly.
        preds = rf.predict(X).tolist()
        probs = None
        if hasattr(rf, "predict_proba"):
            try:
                probs = rf.predict_proba(X).tolist()
            except Exception:
                probs = None

        out = {
            "predictions": preds,
            "probabilities": probs,
            "features_shape": X.shape
        }
        print(json.dumps(out))
        sys.exit(0)
    except Exception as e:
        tb = traceback.format_exc()
        print(json.dumps({"error":"prediction failed","detail":str(e), "trace": tb}))
        sys.exit(3)

if __name__ == "__main__":
    main()
