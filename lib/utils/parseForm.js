import multiparty from "multiparty";

export const config = {
  api: {
    bodyParser: false
  }
};

export function parseMultipartForm(req) {
  return new Promise((resolve, reject) => {
    const form = new multiparty.Form();

    form.parse(req, (error, fields, files) => {
      if (error) {
        reject(error);
        return;
      }

      resolve({ fields, files });
    });
  });
}