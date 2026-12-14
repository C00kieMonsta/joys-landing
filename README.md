# Joy’s Kombucha landing page

Static website with HTML, CSS, JavaScript, and assets. No build step is required.

## Local preview

Run `python3 -m http.server 8000` from this directory, then open
<http://localhost:8000>.

## Deployment

[Deploy website](.github/workflows/deploy.yml) runs after each push to `main`,
including pull request merges. It can also be started from the GitHub Actions
tab with **Run workflow**, selecting `main`.

The workflow uploads `index.html`, `styles.css`, `script.js`, and `assets/` to
S3. It publishes `index.html` after the other files, then invalidates the
CloudFront cache and waits for completion. Deployments run one at a time.
Files use `Cache-Control: no-cache` because their names are not versioned.

Use a bucket dedicated to this website, with no CloudFront origin path. The
S3 sync uses `--delete`, so objects missing from the website files are removed
from the bucket. Repository files and `.DS_Store` files are not uploaded.

### Repository variables

These repository variables are configured in
**Settings → Secrets and variables → Actions → Variables**:

| Variable | Value |
| --- | --- |
| `AWS_REGION` | `eu-north-1` |
| `AWS_ROLE_ARN` | `arn:aws:iam::637224115651:role/joys-landing-github-deploy-prod` |
| `S3_BUCKET` | `aboxho-site-joys-prod-637224115651` |
| `CLOUDFRONT_DISTRIBUTION_ID` | `E25P0XTFD44WD7` |

The CloudFront distribution serves
<https://d7r1d453a47b1.cloudfront.net/> from the bucket root.

### AWS authentication

The workflow uses GitHub OIDC to obtain temporary AWS credentials. No AWS
access keys are required in GitHub secrets.

The `joys-landing-github-deploy-prod` role uses the existing
`token.actions.githubusercontent.com` identity provider with the
`sts.amazonaws.com` audience. Its policies are shown below so the role can
be reviewed or recreated.

Trust policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::637224115651:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:C00kieMonsta@22135261/joys-landing@1495241889:ref:refs/heads/main"
        }
      }
    }
  ]
}
```

This repository uses [immutable OIDC subject claims](https://docs.github.com/en/actions/reference/security/oidc#immutable-subject-claims),
which include the owner and repository IDs. If the repository is renamed or
transferred, update the subject in AWS.

Deployment permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::aboxho-site-joys-prod-637224115651"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::aboxho-site-joys-prod-637224115651/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "cloudfront:CreateInvalidation",
        "cloudfront:GetInvalidation"
      ],
      "Resource": "arn:aws:cloudfront::637224115651:distribution/E25P0XTFD44WD7"
    }
  ]
}
```

The existing CloudFront distribution must retain read access to the bucket.
The workflow does not change hosting, DNS, bucket policies, or public access.
